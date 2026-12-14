#!/bin/bash
# Set up a CPU-only Python env in WSL for precomputing language-model data (lecture 2).
set -e
cd ~
if [ ! -d ~/lm-venv ]; then python3 -m venv ~/lm-venv || { sudo -n apt-get install -y python3-venv; python3 -m venv ~/lm-venv; }; fi
. ~/lm-venv/bin/activate
pip install -q --upgrade pip
pip install -q torch --index-url https://download.pytorch.org/whl/cpu
pip install -q transformers==4.* huggingface_hub
python -c "import torch, transformers; print('torch', torch.__version__, 'transformers', transformers.__version__)"
python -c "from huggingface_hub import snapshot_download; p=snapshot_download('Qwen/Qwen3-0.6B-Base'); print(p)"
