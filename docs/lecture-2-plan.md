# Lecture 2, part 1: what language models are and how they are trained (draft plan)

Status: draft for the author, 2026-12-14. Facts will come from `docs/research-lecture-2.md`
(web research of 2026-12-14) and go into `docs/ai-landscape.md` rows as in lecture 1.

Starting point: the author's text of 17.10.2025 (PDF in the repo root), built on Karpathy's
"Deep Dive into LLMs like ChatGPT". Kept from it: the stages of training, tokens, the next-word
example «Археолог тщательно раскопал древнюю…», attention on the Corinth label, the base model,
Karpathy's conclusions (a token-based, probabilistic simulator of internet text; it recalls,
it does not look up). Changed: fewer definitions up front (AI, generative, GPT, transformer
come where they are needed), and two new parts that did not exist a year ago in this form:
reasoning models and agents.

## The one idea

A language model does one thing: it continues text, token by token, with probabilities
learned from a huge library. Everything else is built on top of that: further training turns
it into an assistant, training on checkable tasks into a "reasoning" model, tools and a loop
into an agent. Each layer adds abilities and its own kind of error, and a researcher has to
know which layer produced an answer.

## Sections (draft)

1. **Продолжить текст.** The student continues the archaeologist sentence, then sees the
   model's probabilities for the next word; the same prompt gives different answers
   (sampling, temperature).
2. **Токены.** Text becomes pieces and numbers. The same museum label in English, Russian,
   Belarusian, Lithuanian and Polish: how many tokens each needs (precomputed with a real
   tokenizer), and why small languages pay more.
3. **Библиотека для обучения.** What goes into pretraining (web crawl, books, code), how it is
   filtered, what is left out: languages, archives that were never digitised. Ties to
   lecture 1 ("who decides what is digitised").
4. **Угадать и поправить.** The training loop: predict, compare with the real next token,
   adjust parameters; billions of times. Text produced at different stages of training. The
   result is a base model, a simulator of internet text.
5. **Внимание и смысл слов.** Words as points in a space (museum near gallery); attention links
   a word to the words it depends on (the Corinth label).
6. **От базовой модели к ассистенту и к «рассуждению».** Instruction tuning and human
   feedback turn the simulator into an assistant; reinforcement learning on tasks with a
   checkable answer gives models that "think" before answering. One heritage question
   answered by a base model, an assistant and a reasoning model.
7. **Агент.** A model plus tools plus a loop: search a catalogue, read, check, write. A
   step-by-step trace of an agent working with an open heritage collection; how long the tasks
   are that agents complete, and how fast that grows.
8. **Что модель знает и чего не знает.** Recall is not lookup: invented references and
   confident errors, why they happen, what a researcher checks. (Short here; part 2 of the
   topic, LLMs in heritage work, takes it further.)

Then 8-10 checked questions, 2 open ones, the report, as in lecture 1.

## Decisions

- **Format (author, 2026-12-14):** as lecture 1, one page with scrolly sections, checked
  questions, open answers and the report; 180 minutes.
- **Defaults until the author says otherwise:** section 1 combines a tiny model trained in the
  page on a small heritage corpus (the student watches its text improve) with precomputed
  answers of a real small model; section 7 shows a recorded run of a real agent on an open
  catalogue (Europeana or Wikidata), not a schematic.

## Tokenizer check (2026-12-14)

The same sentence about the glass plate, tokenised with o200k_base (tiktoken, in `.venv`):
English 10 tokens, Russian 15, Belarusian 19, Polish 19, Lithuanian 20. The Belarusian,
Lithuanian and Polish translations are drafts for the author to check.

## What the research of 2026-12-14 changes (rows of `docs/research-lecture-2.md`)

82 rows L1-L82, checked: numbering without gaps; two surprising rows re-checked by a second
search (the Lancet letter on fabricated references, L-row on METR's Q4 2026 update, which
METR itself marks as unreliable above about 16 hours).

- **2, tokens:** our own count matches the published one: Petrov et al. 2023 (GPT-4 tokenizer)
  give Polish 1.91x, Lithuanian 2.21x, Russian 2.49x, Ukrainian 3.00x, Belarusian 3.55x the
  tokens of English. A 2026 preprint shows the tax is a design choice: a balanced vocabulary
  cuts Ukrainian from 2.22x to 1.30x.
- **3, library:** sizes (Llama 3 about 15 trillion tokens, FineWeb 15T, Olmo 3 fully open
  with its data); who pays for books (Bartz v. Anthropic: lawful books fair use, pirated not;
  $1.5 billion, about $3,000 a book, approved 20 July 2026; the National Library of Norway
  pays rightsholders NOK 45 million a year from 2026). New hook: **models of the past**,
  trained only on old texts (Ranke-4B to 1913-1946, TypewriterLM to 1913, the Polish
  Wieszcz-XIX on 1800-1918 texts, which finds post-1918 words "surprising"). A model is its
  library, with the prejudices of its period.
- **5, inside the model:** Anthropic's tracing work (2025): the model picks the rhyme before
  writing the line; concepts are shared across languages with English as the default; asked
  how it added 36+59 it describes the school method it did not use. Good for a humanities
  audience: the model's account of itself is not evidence.
- **6, assistant and reasoning:** RLHF; reasoning models (OpenAI o1 2024, DeepSeek-R1 2025).
- **7, agent:** "a model using tools in a loop on feedback from the environment"; METR's time
  horizon, doubling every few months, stated with its uncertainty.
- **8, errors:** OpenAI 2025: tests reward guessing over "I don't know"; a Lancet letter
  (May 2026, 2.5 million papers): papers with a non-existent reference rose from 1 in 2,828
  (2023) to 1 in 277 (early 2026).
- **Kept for part 2 of the topic (LLMs in heritage work):** museum deployments (a 2026 scoping
  review found 27, mostly pilots; a Warsaw exhibition chatbot about 60% grounded),
  handwriting LLMs against Transkribus, regional models.
- **Not used:** benchmark leaders of December 2026 (sources disagree); unconfirmed Lithuanian,
  Belarusian and Ukrainian state models.

## Questions for the author

See the chat of 2026-12-14.
