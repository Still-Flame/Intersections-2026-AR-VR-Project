"""Floor targets printed edge to edge with no margins on one A1 sheet (594 x 841 mm), then cut along the
centre lines into four A3 pieces (297 x 420 mm each, portrait), one per pedestal.

  +----------------------+----------------------+
  | 01 Victoria Memorial | 02 Indian Museum     |
  +----------------------+----------------------+
  | 03 College Street    | 04 Howrah Bridge     |
  +----------------------+----------------------+

Each building map is cropped from its north-up source to the quarter's shape (width : height = 297 : 420).
Howrah Bridge runs east-west, so its map is cropped landscape around the bridge and turned 90 degrees
anticlockwise to fit its piece: on the sheet, east is at the top of that map (js/locations.js turns the model to match).

Writes for each map a print image and a compile image (for tools/compile-targets.html), plus:
  floor_targets_A1.pdf       the exhibit sheet
  floor_targets_A4_test.pdf  one map per A4 page (198 x 280 mm, 6 mm margin) for testing, Eiffel Tower included
Usage: python3 make_targets_a1.py <reference-images folder>   (run from this folder; writes here, then move the
images to source/ and the PDFs to print/, and compile the *_compile.jpg images with tools/compile-targets.html)"""
import sys, json
from PIL import Image, ImageFilter
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
U = sys.argv[1].rstrip('/') + '/'
Q = 297 / 420                                  # quarter: width / height
maps = [
  dict(n='01', id='victoria_memorial', title='Victoria Memorial Hall', src=U + 'victoria-memorial/topdown/01_victoria_memorial_topdown_Esri.jpg', extent=420, cell=(0, 1)),
  dict(n='02', id='indian_museum', title='Indian Museum', src=U + 'indian-museum/topdown/02_indian_museum_topdown_Esri.jpg', extent=270, cell=(1, 1)),
  dict(n='03', id='college_street', title='College Street & Indian Coffee House', src=U + 'college-street/topdown/03_college_street_coffee_house_topdown_Esri.jpg', extent=320, cell=(0, 0)),
  dict(n='04', id='howrah_bridge', title='Howrah Bridge', src=U + 'howrah-bridge/topdown/04_howrah_bridge_topdown_Esri.jpg', extent=None, cell=(1, 0), rotate=True),
]
info = {}
for m in maps:
    im = Image.open(m['src']).convert('RGB'); S = im.size[0]
    if m.get('rotate'):
        # keep the tight band around the bridge (height S / 1.6, as before) and trim the approach roads to fit
        ch = round(S / 1.6); cw = round(ch / Q)
        x0, y0 = (S - cw) // 2, (S - ch) // 2
        c = im.crop((x0, y0, x0 + cw, y0 + ch)).transpose(Image.ROTATE_90)    # anticlockwise: east to the top
    else:
        ch = S; cw = round(S * Q); x0, y0 = (S - cw) // 2, 0
        c = im.crop((x0, y0, x0 + cw, y0 + ch))
    pw = 2480; ph = round(pw / Q)                                              # 212 dpi at 297 x 420 mm
    c.resize((pw, ph), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2)).save(f"{m['n']}_{m['id']}_target_print.jpg", quality=92)
    c.resize((1024, round(1024 / Q)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.5, 50, 2)).save(f"{m['n']}_{m['id']}_target_compile.jpg", quality=92)
    info[m['id']] = dict(crop_px=[x0, y0, cw, ch], src_px=S, source_pixels_across_print=c.size[0],
                         real_width_m=(m['extent'] * cw / S) if m['extent'] else None, rotated=bool(m.get('rotate')))
# A1 sheet, no margins
c = canvas.Canvas('floor_targets_A1.pdf', pagesize=(594 * mm, 841 * mm))
for m in maps:
    cx, cy = m['cell']
    c.drawImage(f"{m['n']}_{m['id']}_target_print.jpg", cx * 297 * mm, cy * 420.5 * mm, 297 * mm, 420.5 * mm)
c.showPage(); c.save()
# A4 test pages: 198 x 280 mm, 6 mm margin, a one-line label underneath
c = canvas.Canvas('floor_targets_A4_test.pdf', pagesize=A4)
pages = [dict(n='00', id='eiffel', title='Tour Eiffel (test target, 198 x 255 mm)', file='source/00_eiffel_target_print.jpg', w=198, h=254.8)] + \
        [dict(n=m['n'], id=m['id'], title=m['title'] + (' (east at the top)' if m.get('rotate') else ''), file=f"{m['n']}_{m['id']}_target_print.jpg", w=198, h=280) for m in maps]
for p in pages:
    W, H = A4[0] / mm, A4[1] / mm
    c.drawImage(p['file'], 6 * mm, (H - 6 - p['h']) * mm, p['w'] * mm, p['h'] * mm)
    c.setFont('Times-Roman', 7); c.drawString(6 * mm, 3 * mm, f"{p['n']}  {p['title']}. Map {p['w']:.0f} mm wide: print at 100% / actual size. Imagery: Esri, Maxar, Earthstar Geographics; Eiffel: IGN")
    c.showPage()
c.save()
json.dump(info, open('target_info_a1.json', 'w'), indent=1)
for k, v in info.items(): print(k, v)
