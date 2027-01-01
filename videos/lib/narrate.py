"""Speaks each line of a JSON list ([{"file": ..., "text": ...}]) into a WAV file.

Usage: narrate.py <kokoro model folder> <lines.json>
"""

import json
import sys

import sherpa_onnx
import soundfile

VOICE = 0  # Kokoro v0.19's "af"
SPEED = 1.0

model, lines = sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8"))
tts = sherpa_onnx.OfflineTts(
    sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=f"{model}/model.onnx",
                voices=f"{model}/voices.bin",
                tokens=f"{model}/tokens.txt",
                data_dir=f"{model}/espeak-ng-data",
            ),
            num_threads=4,
        )
    )
)
for line in lines:
    audio = tts.generate(line["text"], sid=VOICE, speed=SPEED)
    soundfile.write(line["file"], audio.samples, audio.sample_rate)
