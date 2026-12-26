"""Version 12, weathertight shell only: materials -> v12-weathertight.xlsx and rooms/estimate12.js.
Run: python3 estimate/make_v12_shell.py
Quantities are worked out from rooms/building12.js (feet unless marked). Prices are the same December 2026
budget figures as make_v9.py, before sales tax, except where noted."""
import json, math, os, re, unicodedata
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

HERE = os.path.dirname(os.path.abspath(__file__))
# ---- geometry ----------------------------------------------------------------------------------
L, W = 40.0, 240.5/12; PER = 2*(L + W)
BLOCK, PLATE = 96, 240.92                    # top of the block; bottom of the roof at the wall face, in.
SL = math.hypot(12, 8)/12
roof = 2*(120.25+24)/12*SL*43                # 2 ft eaves, 18 in. rakes
WIN1 = [32]*7 + [24]; SF = (193, 52)
open1 = (sum(WIN1)*48 + SF[0]*SF[1] + 3*36*84)/144
open2 = (30*30 + 2*48*72 + 2*36*60 + 30*30 + 2*48*72)/144
screens = (6*42.67*66 + 4*50*66 + 2*96*64/2)/144
patio_op = (36*30 + 36*84)/144
gable = W*(120.25*8/12/12)/2
siding = PER*(PLATE-BLOCK)/12 + 2*gable - open2 - screens
patio_face = 19*9 + 19*6.33/2 - patio_op + 45*3
block_face = PER*(BLOCK+4)/12 - open1        # from the ground, 4 in. below the floor
floor_in = 38.73*18.77; hole = 124*44/144
short = (PER*12/16 + 12)*8.25/12/16          # 8 1/4 in. studs, in 16 ft boards
bucks = (sum(2*(w+48) for w in WIN1) + 2*(SF[0]+SF[1]) + 3*(2*84+36))/12

C, E, A = 'Online price', 'My estimate', 'Allowance'
S = []
def sec(name, rows): S.append((name, rows))
sec('Block walls and openings', [
 ('Mortar, type S, 80 lb', 6, .1, 'bag', 13, E, 'Repairing the joints before the block is sealed'),
 ('Grout for the block cells', 5.3, .1, 'cu yd', 195, E, '⚠ Engineer to design. Upright cells about every 4′ and beside openings, and the top course'),
 ('Rebar, #5, 20′', 54*8/20, .08, 'each', 15, E, 'Upright bars in the block, to hold the new walls and roof down'),
 ('Epoxy and dowels into the footing', 54, 0, 'each', 9, E, 'One for each upright bar'),
 ('Steel lintel over the kitchen window', 1, 0, 'each', 1800, A, '⚠ Engineer to size. The opening is 16′ wide with one course of block over it, and one end of the ridge beam lands above it'),
 ('Pressure-treated 2×8×16, frames for the openings', bucks/16, .12, 'each', 26, E, 'What the first-floor windows and doors fasten to'),
 ('Sill plate, pressure-treated 2×8×16', PER/16, .1, 'each', 26, E, 'On top of the block, with a foam sill seal'),
 ('Anchor bolts, ⅝″, for the sill plate', 50, .05, 'each', 6, E, 'About every 32″, set in the grouted top course'),
 ('Short wall on the block, 2×8×16', short + 2*PER/16, .08, 'each', 24, E, 'Studs and double top plate: 12¾″ high, up to the second-floor joists'),
 ('Hold-downs, straps and plate ties', 1, 0, 'set', 650, E, '⚠ Engineer to design'),
 ('Water repellent for the block, two coats', block_face, .1, 'sq ft', .85, E, f'{block_face:,.0f} sq ft. Clear and breathable. Bare block soaks up driving rain, so it is part of making the house weathertight'),
])
sec('Second floor framing', [
 ('Joists, 2×12×20, Douglas fir No. 1', 50, .04, 'each', 74, C, 'At 12″, with the built-up framing round the stair opening. No. 1 grade is often a special order'),
 ('Rim boards, 2×12×16', PER/16, .08, 'each', 43, C, ''),
 ('Joist hangers, 2×12', 12, 0, 'each', 4.5, E, 'At the stair opening only'),
 ('Heavy hangers at the stair opening', 4, 0, 'each', 45, E, ''),
 ('Subfloor, ¾″ tongue-and-groove, 4×8', (floor_in-hole)/32, .1, 'sheet', 55, C, f'{floor_in-hole:,.0f} sq ft'),
 ('Subfloor adhesive and screws', 1, 0, 'set', 230, E, ''),
 ('Temporary stair, rails and tarps', 1, 0, 'set', 350, A, 'The finished stair is not in this list'),
])
sec('Second-floor walls and roof framing', [
 ('Studs, 2×6×10', 118, .1, 'each', 11, E, 'Outside walls, the wall to the screened patio, patio posts and knee walls'),
 ('Studs, 2×6×16, gable walls', 38, .1, 'each', 18, E, ''),
 ('Plates, 2×6×16', 27, .08, 'each', 18, E, ''),
 ('Overhang ladders and bracing, 2×4×10', 30, .1, 'each', 7, E, 'No inside walls'),
 ('Rafters and headers, 2×12×16', 88, .06, 'each', 43, C, 'Rafters at 16″, outside rafters, skylight framing and window headers'),
 ('Ridge beam, glulam, priced as 5⅛″ × 16½″', 43, .03, 'ft', 48, E, '⚠ Engineer to size. Deeper than version 9\'s because it spans about 21′ over the large bedroom'),
 ('Ridge beam posts, engineered 5¼″', 45, 0, 'ft', 16, E, 'Carried down to the foundation'),
 ('Wall sheathing, ½″ plywood, 4×8', siding/32, .12, 'sheet', 29, E, f'{siding:,.0f} sq ft, from the top of the block up'),
 ('Roof sheathing, ⅝″ plywood, 4×8', roof/32, .1, 'sheet', 38, C, f'{roof:,.0f} sq ft'),
 ('Rafter hangers, ties and straps', 1, 0, 'set', 1400, E, ''),
 ('Nails, screws and structural screws', 1, 0, 'set', 800, A, ''),
 ('House wrap and tape', siding+patio_face, .15, 'sq ft', .28, E, ''),
])
sec('Roof', [
 ('Standing-seam steel panels, 24 gauge, black', roof, .1, 'sq ft', 4.25, C, 'Main roof only, with clips and screws'),
 ('Ridge, edge and eave trim', 197, .1, 'ft', 7.5, E, ''),
 ('Ice and water barrier', 2*43*6, .1, 'sq ft', .75, E, '6′ up from both eaves'),
 ('Synthetic underlayment', roof-516, .1, 'sq ft', .16, E, ''),
 ('Ridge vent and eave vents', 129, .05, 'ft', 4.5, E, ''),
 ('Skylights, 2′ × 4′, curb-mounted', 2, 0, 'each', 310, C, 'Fixed, laminated low-E glass, 22½″ × 46½″'),
 ('Skylight curbs and metal flashing', 2, 0, 'set', 230, E, ''),
 ('Fascia, 2×8 with metal cover', 144, .1, 'ft', 7, E, ''),
 ('Cedar tongue-and-groove, roof overhangs', 259, .12, 'sq ft', 6.75, E, 'Closes in the eaves and gable ends'),
 ('Clear finish for the cedar', 1, 0, 'set', 150, E, ''),
 ('Patio deck: waterproof membrane and drains', 235, .15, 'sq ft', 4, E, '⚠ The screened patio\'s floor is a roof over the rooms below, so it has to be watertight too'),
])
sec('Metal siding', [
 ('Metal siding, grey, hidden fasteners', siding+patio_face, .12, 'sq ft', 4.25, C, f'{siding:,.0f} sq ft outside and {patio_face:,.0f} sq ft inside the patio'),
 ('Siding corners, base flashing and trim', 460, .1, 'ft', 5, E, 'Includes the flashing where the siding laps over the block'),
])
sec('Windows and outside doors', [
 ('Windows, 32″ × 48″', 7, 0, 'each', 950, E, 'N1, N2, S1, S3, S4, W1, W2. Installers quote $900 to $1,500 a window with labor; no price for the window alone is published. Get a dealer quote'),
 ('Window, 24″ × 48″', 1, 0, 'each', 850, E, 'S2'),
 ('Windows, 48″ × 72″', 4, 0, 'each', 1800, E, 'U1, U2, U6, U11: the upstairs bedroom. They have to open wide enough to climb out of'),
 ('Windows, 36″ × 60″', 2, 0, 'each', 1250, E, 'U4, U9'),
 ('Windows, 30″ × 30″', 2, 0, 'each', 700, E, 'U3, U5'),
 ('Window, 36″ × 30″', 1, 0, 'each', 750, E, 'U8, to the patio'),
 ('Kitchen window, four units, each 4′-0″ × 4′-4″', 4, 0, 'each', 1150, E, 'SF, joined on site. ⚠ Kolbe to confirm the joints'),
 ('Joining kit and reinforcing for the kitchen window', 1, 0, 'set', 600, A, ''),
 ('Glass doors, 3′ × 7′, fiberglass', 4, 0, 'each', 2900, E, 'D1, D3, D4 and U7'),
 ('Door handles, locks and hinges', 4, 0, 'set', 300, E, ''),
 ('Sill pans, outside trim and sills', 1, 0, 'set', 700, A, ''),
 ('Flashing tape and sealant', 1, 0, 'set', 520, E, ''),
])
KW, MID = 'Forgent Series', ', Midnight outside'
BRANDS = {
 'Windows, 32″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'N1 N2 S1 S3 S4 W1 W2'), 'Window, 24″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'S2'),
 'Windows, 48″ × 72″': ('Kolbe', KW+' casement pair'+MID, 'you', 'U1 U2 U6 U11'), 'Windows, 36″ × 60″': ('Kolbe', KW+' double hung'+MID, 'you', 'U4 U9'),
 'Windows, 30″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U3 U5'), 'Window, 36″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U8'),
 'Kitchen window, four units, each 4′-0″ × 4′-4″': ('Kolbe', KW+' direct set'+MID, 'you', 'SF'), 'Joining kit and reinforcing for the kitchen window': ('Kolbe', KW, 'you', ''),
 'Glass doors, 3′ × 7′, fiberglass': ('Kolbe', KW+' swinging patio door'+MID, 'you', 'D1 D3 D4 U7'), 'Door handles, locks and hinges': ('Kolbe', 'hardware to match the Forgent doors', 'you', ''),
 'Skylights, 2′ × 4′, curb-mounted': ('Velux', 'FCM 2246, fixed curb mount', 'you', 'Skylight_1 Skylight_2'),
 'Subfloor, ¾″ tongue-and-groove, 4×8': ('Huber', 'AdvanTech', 'me', ''), 'Joist hangers, 2×12': ('Simpson Strong-Tie', 'LUS210', 'me', ''), 'Rafter hangers, ties and straps': ('Simpson Strong-Tie', '', 'me', ''),
}
names = [x[0] for _, rows in S for x in rows]; assert all(k in names for k in BRANDS) and len(set(names)) == len(names)
order = lambda q, w: math.ceil(round(round(q, 1)*(1+w), 2))
TAX, CONT, LOW, HIGH = .06, .10, .15, .25
full = lambda m: m*(1+TAX)*(1+CONT)
cost = {n: sum(order(x[1], x[2])*x[4] for x in rows) for n, rows in S}
total = full(sum(cost.values()))

# ---- left for later, rounded, tax and contingency in ------------------------------------------------
porch = 4*290 + 40*22 + 39*11 + 4*150 + 9*38 + 258*(4.25+.75) + 73*7.5 + 256*4 + 200
gutters = 91*(4.5+9) + 49*5 + 290 + 30*6 + 500
LATER = [('Front porch: posts, footings, framing, metal roof and pine ceiling', full(porch)), ('Gutters, guards, downspouts, their pipes and snow guards', full(gutters)), ('Patio screens', full(order(screens, .05)*15))]

# ---- the viewer's list ---------------------------------------------------------------------------
slug = lambda t: re.sub('[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t).lower().replace('⅝', '5-8').replace('¾', '3-4').replace('½', '1-2')).strip('-')[:60]
data = []
for name, rows in S:
    items = []
    for item, q, w, unit, price, basis, note in rows:
        b = BRANDS.get(item, ('', '', '', ''))
        items.append(dict(id=f'{slug(name)[:14].strip("-")}-{slug(item)}', name=item, brand=b[0], product=b[1], by=b[2], marks=[m.replace('_', ' ') for m in b[3].split()], qty=order(q, w), unit=unit, price=price, basis=basis, measured=round(q, 1), waste=w, note=note))
    data.append(dict(id=slug(name), name=name, items=items))
ids = [i['id'] for s in data for i in s['items']]; assert len(set(ids)) == len(ids)
scope = 'Materials only, no labor, and only what makes the house weathertight. Not included: insulation, plumbing, electrical, heating, drywall, finishes, the finished stair, the front porch, gutters, patio screens, and taking down what is there now.'
with open(os.path.join(HERE, '../rooms/estimate12.js'), 'w') as f:
    f.write('// Version 12 materials to make the house weathertight. Made by estimate/make_v12_shell.py: change it there, not here.\nexport default ' + json.dumps(dict(key='v12-shell', version='Version 12', title='Weathertight materials · Version 12', scope=scope, file='version-12-weathertight.csv', date='December 2026', tax=TAX, contingency=CONT, low=LOW, high=HIGH, sections=data), ensure_ascii=False, indent=1) + ';\n')

# ---- workbook ------------------------------------------------------------------------------------
wb = Workbook(); su = wb.active; su.title = 'Summary'; m = wb.create_sheet('Materials'); no = wb.create_sheet('Notes')
hd, inp = PatternFill('solid', fgColor='E8EAED'), PatternFill('solid', fgColor='FFF4CC')
B, wrap, usd = Font(bold=True), Alignment(wrap_text=True, vertical='top'), '"$"#,##0'
m.append(['Section', 'Item', 'Order qty', 'Unit', 'Unit price', 'Cost', 'Price from', 'Measured', 'Waste', 'What it covers', 'Brand and product'])
n = 2
for name, rows in S:
    for item, q, w, unit, price, basis, note in rows:
        m.append([name, item, f'=ROUNDUP(ROUND(H{n}*(1+I{n}),2),0)', unit, price, f'=C{n}*E{n}', basis, round(q, 1), w, note, ' '.join(BRANDS.get(item, ('', ''))[:2]).strip()]); n += 1
last = n-1
for row in m.iter_rows(min_row=1, max_row=last):
    for c in row: c.alignment = wrap
    if row[0].row == 1:
        for c in row: c.fill = hd; c.font = B
        continue
    row[4].fill = inp; row[4].number_format = '"$"#,##0.00'; row[5].number_format = usd; row[7].number_format = '#,##0.0'; row[8].number_format = '0%'
for col, w in zip('ABCDEFGHIJK', [24, 40, 10, 8, 11, 11, 13, 11, 8, 60, 44]): m.column_dimensions[col].width = w
m.freeze_panes = 'C2'; m.auto_filter.ref = f'A1:K{last}'
su['A1'] = 'Version 12: materials to make the house weathertight'; su['A1'].font = Font(bold=True, size=14)
su['A2'] = 'December 2026 · materials only, no labor. Keeps the existing block walls and slab.'
end = 15 + len(S)
for r, a, b, f in [(4, 'Materials', f'=B{end+1}', usd), (5, 'Sales tax', '=B4*B10', usd), (6, 'Contingency', '=(B4+B5)*B11', usd), (7, 'Estimated total', '=SUM(B4:B6)', usd), (8, 'Likely range, low', '=B7*(1-B12)', usd), (9, 'Likely range, high', '=B7*(1+B13)', usd), (10, 'Sales tax rate (Pennsylvania)', TAX, '0%'), (11, 'Contingency rate', CONT, '0%'), (12, 'Range below', LOW, '0%'), (13, 'Range above', HIGH, '0%')]:
    su.cell(r, 1, a); c = su.cell(r, 2, b); c.number_format = f
    if r >= 10: c.fill = inp; su.cell(r, 3, 'Change this and the totals follow')
    if r == 7: su.cell(r, 1).font = c.font = Font(bold=True, size=12)
for i, t in enumerate(['Section', 'Cost', 'Share'], 1): c = su.cell(15, i, t); c.fill = hd; c.font = B
for i, (name, _) in enumerate(S):
    r = 16+i; su.cell(r, 1, name); su.cell(r, 2, f'=SUMIFS(Materials!$F$2:$F${last},Materials!$A$2:$A${last},A{r})').number_format = usd; su.cell(r, 3, f'=B{r}/$B${end+1}').number_format = '0%'
su.cell(end+1, 1, 'Materials total').font = B; c = su.cell(end+1, 2, f'=SUM(B16:B{end})'); c.font = B; c.number_format = usd
su.cell(end+3, 1, 'Left for later, not in the total (rough, tax and contingency in)').font = B
for i, (a, v) in enumerate(LATER): su.cell(end+4+i, 1, a).alignment = wrap; su.cell(end+4+i, 2, round(v, -2)).number_format = usd
su.column_dimensions['A'].width = 52; su.column_dimensions['B'].width = 14; su.column_dimensions['C'].width = 34
for i, (a, b) in enumerate([
 ('Weathertight means', 'Roof on, walls closed in and sided, windows, skylights and outside doors in, and the bare block sealed. Inside it is still bare framing and block.'),
 ('Not in the total', 'Labor, machines, scaffolding, dumpsters, taking down the old roof and windows, engineer, permits and delivery. Insulation, plumbing, electrical, heating, drywall, finishes and the finished stair. The front porch, gutters and patio screens, which are priced roughly on the Summary.'),
 ('Assumed', 'The block and footing are sound. The existing window and door openings and their lintels are where the new ones go, except the kitchen window, which needs a new steel lintel. The openings were never measured on site.'),
 ('House wrap', 'If the siding waits, the wrap covers the walls in the meantime. Most brands allow about four months of sun; check the one you buy.'),
 ('Online price', 'Set within prices or ranges found online in December 2026, many of them national guides. The sources are in the version 9 estimate.'),
 ('My estimate', 'A budget figure for a typical mid-range product. No current price was found or looked up.'),
 ('Allowance', 'A round sum for something not designed or chosen yet.')], 1):
    no.cell(i, 1, a).font = B; no.cell(i, 1).alignment = wrap; no.cell(i, 2, b).alignment = wrap
no.column_dimensions['A'].width = 24; no.column_dimensions['B'].width = 95
wb.save(os.path.join(HERE, 'v12-weathertight.xlsx'))
print({k: round(v) for k, v in cost.items()}, 'materials', round(sum(cost.values())), 'total', round(total), 'range', round(total*(1-LOW)), round(total*(1+HIGH)))
print({k[:14]: round(v) for k, v in LATER}, dict(roof=round(roof), siding=round(siding), patio=round(patio_face), block=round(block_face)))
