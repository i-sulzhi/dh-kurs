"""Real runs of Qwen3 models for lecture 2, sections 2.5, 2.6 and 2.8. Writes src/lecture2/runs-data.js.

    wsl -d Ubuntu -- bash -lc ". ~/lm-venv/bin/activate && cd /mnt/c/code/dh-kurs && python tools/wsl/lecture2_runs.py [part]"

part: attention, words, answers, refs, or all (default). Each part is saved into the same file,
so parts can be rerun one at a time.

- attention: the Corinth label (from the author's lecture of 17.10.2025); for every layer, the
  attention of each word to each earlier word, averaged over heads and over the word's tokens.
  The first token is left out (models park much attention there, a known "attention sink"), and
  the rest is renormalised.
- words: heritage words as points: the hidden state of a middle layer for the word alone, the
  mean over its tokens; cosine similarities and a 2-D projection (PCA).
- answers: one question to the base model, to the chat model without thinking and with thinking.
- refs: the chat model asked for publications; the answers are checked by hand later.
"""
import json
import os
import sys
import torch


def pick_device():
    if os.environ.get("LM_DTYPE") == "bf16":  # the PC: half the memory of float32 on the processor
        return "cpu", torch.bfloat16
    """CUDA (a GTX/RTX card), Apple MPS (an M-series Mac) or the processor; same results up to rounding."""
    if torch.cuda.is_available():
        return "cuda", torch.float16
    if torch.backends.mps.is_available():
        return "mps", torch.float16
    return "cpu", torch.float32


DEVICE, DTYPE = pick_device()
from transformers import AutoModelForCausalLM, AutoTokenizer
from huggingface_hub import HfApi

OUT = "src/lecture2/runs-data.js"
BASE = "Qwen/Qwen3-1.7B-Base"
CHAT = "Qwen/Qwen3-1.7B"
SEED = 1912

LABEL = ("Это керамическое изделие было изготовлено в древнем Коринфе. Город славился своими "
         "гончарными мастерскими. На сосуде изображены типичные коринфские узоры.")
WORDS = ["музей", "галерея", "выставка", "экспонат", "архив", "библиотека", "рукопись", "летопись",
         "раскопки", "археолог", "курган", "керамика", "икона", "фреска", "собор", "монастырь",
         "фотография", "негатив", "объектив", "снимок"]
QUESTION = "Что такое провенанс музейного предмета?"
# The first run asked about Prokudin-Gorsky; since 2026-12-14 the lecture asks about a scholar the
# students of EHU know, whose real articles can be looked up.
REFS = os.environ.get("REFS_PROMPT", "Назови три научные статьи философа Владимира Фурса: название, год, журнал.")


def load(name):
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=DTYPE, attn_implementation="eager").to(DEVICE)
    model.eval()
    return tok, model, HfApi().model_info(name).sha


def words_of(tok, text):
    """Tokens of a text and, for each, the index of the word it belongs to (by spaces)."""
    enc = tok(text, return_offsets_mapping=True)
    ids, offs = enc.input_ids, enc.offset_mapping
    bounds, start = [], 0
    for w in text.split(" "):
        bounds.append((start, start + len(w)))
        start += len(w) + 1
    owner = []
    for a, b in offs:
        mid = (a + b) / 2 if b > a else a
        owner.append(next((i for i, (s, e) in enumerate(bounds) if s <= mid < e + 1), len(bounds) - 1))
    return ids, owner, [w for w in text.split(" ")]


def attention(tok, model):
    ids, owner, words = words_of(tok, LABEL)
    with torch.no_grad():
        att = model(torch.tensor([ids], device=DEVICE), output_attentions=True).attentions  # layers x [1, heads, q, k]
    W = len(words)
    layers = []
    for a in att:
        m = a[0].float().cpu().mean(0)  # q x k, averaged over heads
        m[:, 0] = 0       # the attention sink on the first token
        m = m / m.sum(-1, keepdim=True).clamp(min=1e-9)
        agg = torch.zeros(W, W)
        cnt = torch.zeros(W)
        for q in range(len(ids)):
            cnt[owner[q]] += 1
            for k in range(q + 1):
                agg[owner[q], owner[k]] += m[q, k]
        agg = agg / cnt.clamp(min=1).unsqueeze(1)
        layers.append([[round(float(agg[i, j]), 4) for j in range(W)] for i in range(W)])
    return {"text": LABEL, "words": words, "layers": layers, "heads": att[0].shape[1]}


def word_points(tok, model):
    """Each word inside the same carrier phrase, the mean hidden state of its own tokens in the
    middle layer. The first position of any input carries huge values in every word ("attention
    sink", "massive activations"), so it is left out, and every dimension is standardised over
    the words before cosines, so that no single dimension decides the similarity."""
    layer = model.config.num_hidden_layers // 2
    carrier = "В тексте встретилось слово"
    n0 = len(tok(carrier).input_ids)
    vecs = []
    for w in WORDS:
        ids = tok(f"{carrier} {w}").input_ids
        with torch.no_grad():
            hs = model(torch.tensor([ids], device=DEVICE), output_hidden_states=True).hidden_states[layer][0]
        vecs.append(hs[n0:].float().mean(0).cpu())
    X = torch.stack(vecs)
    Z = (X - X.mean(0)) / X.std(0).clamp(min=1e-6)
    Zn = Z / Z.norm(dim=1, keepdim=True)
    sim = Zn @ Zn.T
    U, S, V = torch.pca_lowrank(Z, q=2, center=False)
    P = Z @ V[:, :2]
    return {"layer": layer, "words": WORDS, "dims": int(X.shape[1]), "device": DEVICE, "carrier": carrier,
            "sim": [[round(float(sim[i, j]), 4) for j in range(len(WORDS))] for i in range(len(WORDS))],
            "xy": [[round(float(P[i, 0]), 3), round(float(P[i, 1]), 3)] for i in range(len(WORDS))]}

def generate(tok, model, text, max_new, temp, chat=None, think=False):
    torch.manual_seed(SEED)
    if chat:
        text = tok.apply_chat_template([{"role": "user", "content": text}], tokenize=False,
                                       add_generation_prompt=True, enable_thinking=think)
    ids = tok(text, return_tensors="pt").input_ids.to(DEVICE)
    out = model.generate(ids, attention_mask=torch.ones_like(ids), do_sample=True, temperature=temp, top_p=0.95, top_k=20,
                         max_new_tokens=max_new, pad_token_id=tok.eos_token_id)
    return tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True), int(out.shape[1] - ids.shape[1])


def split_think(s):
    if "</think>" in s:
        a, b = s.split("</think>", 1)
        return a.replace("<think>", "").strip(), b.strip()
    return "", s.strip()


def save(data):
    """Written after every part, so that a crash keeps what was already computed."""
    data.setdefault("device", DEVICE)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generated by tools/wsl/lecture2_runs.py; do not edit by hand.\n")
        f.write("export const RUNS = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")


def main():
    part = sys.argv[1] if len(sys.argv) > 1 else "all"
    data = {}
    if os.path.exists(OUT):
        body = open(OUT, encoding="utf-8").read()
        data = json.loads(body[body.index("{"):body.rstrip().rstrip(";").rindex("}") + 1])
    if part in ("attention", "words", "answers", "all"):
        tok, model, rev = load(BASE)
        data["base"] = {"model": BASE, "revision": rev, "layers": model.config.num_hidden_layers}
        if part in ("attention", "all"):
            data["attention"] = attention(tok, model)
            print("attention", data["attention"]["words"])
            save(data)
        if part in ("words", "all"):
            data["points"] = word_points(tok, model)
            print("words layer", data["points"]["layer"])
            save(data)
        if part in ("answers", "all"):
            s, n = generate(tok, model, QUESTION, 160, 0.7)
            data.setdefault("answers", {})["base"] = {"text": s, "tokens": n}
            print("BASE:", s[:400])
            save(data)
        del model
        import gc; gc.collect()
    if part in ("answers", "refs", "all"):
        tok, model, rev = load(CHAT)
        data["chat"] = {"model": CHAT, "revision": rev}
        if part in ("answers", "all"):
            s, n = generate(tok, model, QUESTION, 400, 0.7, chat=True, think=False)
            data.setdefault("answers", {})["chat"] = {"text": split_think(s)[1], "tokens": n}
            print("CHAT:", s[:600])
            save(data)
            s, n = generate(tok, model, QUESTION, 1500, 0.6, chat=True, think=True)
            th, ans = split_think(s)
            data["answers"]["think"] = {"thinking": th, "text": ans, "tokens": n}
            print("THINK:", th[:600], "\nANSWER:", ans[:600])
            save(data)
            data["question"] = QUESTION
        if part in ("refs", "all"):
            s, n = generate(tok, model, REFS, 500, 0.7, chat=True, think=False)
            data["refs"] = {"prompt": REFS, "text": split_think(s)[1], "tokens": n}
            print("REFS:", s)
            save(data)
    save(data)


if __name__ == "__main__":
    main()
