"""Prompt matrix for the 360° turnaround sheets.

Each sheet is ONE generated image with four views of the same model (front, ¾, side,
back), so the face and body stay identical through the turn. tools/split_sheets.py
cuts the sheets into frames; tools/recolor_turntable.py recolours them.

Usage (run from the project root):
  python3 tools/sheet_prompts.py list <chunk>            -> JSON [{file, prompt, params}] still missing
  python3 tools/sheet_prompts.py save <result.txt> <file> -> decode a generate_image result
  python3 tools/sheet_prompts.py status
Chunks: <gender>-<length>, e.g. men-short, women-regular
"""
import base64, json, os, sys

OUT = 'assets/sheets/src'
MODEL = {
    'men': ('man', 'an athletic man (180 cm, medium build, light olive skin, short dark hair, light stubble, neutral calm expression)'),
    'women': ('woman', 'a slim woman (170 cm, light skin, brown hair tied back in a low bun, minimal makeup, neutral calm expression)'),
}
SLEEVE = {
    'short': 'classic short sleeves ending mid-bicep',
    'elbow': 'longer sleeves ending exactly at the elbow',
    'long': 'long sleeves reaching the wrists',
}
EASE = {
    'slim': 'slim fit that follows the body closely through the chest, waist and arms',
    'regular': 'regular straight fit that skims the body',
    'relaxed': 'relaxed boxy fit, roomy through the body with soft drape and slightly dropped shoulders',
}
LENGTH = {
    'short': 'shorter length with the hem sitting exactly at the trouser waistband',
    'regular': 'classic length with the hem just below the trouser waistband',
    'long': 'longer length with the hem falling well below the hip, covering the top of the trouser pockets',
}
PARAMS = {'aspect_ratio': '16:9', 'output_format': 'jpeg', 'output_compression': 88, 'quality': 'medium', 'provider': 'openai'}


def prompt(g, sleeve, ease, length):
    noun, desc = MODEL[g]
    return (f"Fashion e-commerce turnaround sheet: four views of the SAME {noun} shown side by side in one image, widely spaced "
            f"with generous empty background between the figures so arms never touch, identical scale, identical framing from the "
            f"top of the head to mid-thigh, full face visible in each view. Left to right: (1) front view facing the camera, "
            f"(2) three-quarter view, body turned 45 degrees to the right, (3) full side profile facing right, (4) back view. "
            f"The model is {desc}, standing straight, arms relaxed close to the body. The model wears a plain crew-neck t-shirt with "
            f"{SLEEVE[sleeve]}, {EASE[ease]}, {LENGTH[length]}, in solid chroma-key green (pure bright green, uniform colour, "
            f"no logos, no prints), with plain off-white tailored trousers. A small cream woven label tag is sewn into the left side "
            f"seam near the bottom hem. Seamless warm off-white studio paper background, soft even diffused light, realistic cotton "
            f"folds. Photorealistic, sharp, consistent catalogue look.")


def shots(chunk):
    g, length = chunk.split('-')
    for sleeve in SLEEVE:
        for ease in EASE:
            yield f'{OUT}/{g}-{sleeve}-{ease}-{length}.jpg', prompt(g, sleeve, ease, length)


CHUNKS = [f'{g}-{l}' for g in MODEL for l in LENGTH]

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'list':
        print(json.dumps([{'file': f, 'prompt': p, 'params': PARAMS} for f, p in shots(sys.argv[2]) if not os.path.exists(f)], indent=1))
    elif cmd == 'save':
        data = json.load(open(sys.argv[2]))
        os.makedirs(OUT, exist_ok=True)
        with open(sys.argv[3], 'wb') as fh:
            fh.write(base64.b64decode(data['images'][0]['base64_data']))
        print('saved', sys.argv[3])
    elif cmd == 'status':
        for c in CHUNKS:
            all_ = list(shots(c))
            print(c, sum(os.path.exists(f) for f, _ in all_), '/', len(all_))
