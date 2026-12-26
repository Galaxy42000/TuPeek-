"""Version 12: lumber and sheathing list for the house envelope, to send out for bids.
-> v12-lumber-bid.xlsx.  Run: python3 estimate/make_lumber12.py
Cut lengths (inches) are measured from the viewer's Framing layer (js/framingBuilder.js), packed into stock
lengths here. Where the drawing is simplified, the list follows normal practice instead: gable walls round
heated rooms have studs running full height, corners have an extra stud, skylights and gables get blocking."""
import math, os
from collections import OrderedDict
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.pagebreak import Break

Fnt = lambda **k: Font(name='Calibri', **k)
HERE = os.path.dirname(os.path.abspath(__file__))
KERF = .125
def pack(cuts, stock):
    """Boards of `stock` feet needed for cuts [(count, inches)]; runs longer than a board are spliced."""
    S, small, n = stock*12, [], 0
    for c, L in cuts:
        full, rest = int((L - .01)//S), L - S*int((L - .01)//S)
        n += c*full; small += [rest]*c
    bins = []
    for L in sorted(small, reverse=True):
        for i, r in enumerate(bins):
            if L <= r + .01: bins[i] = r - L - KERF; break
        else: bins.append(S - L - KERF)
    return n + len(bins)
def order(n, spare): return math.ceil(n*(1+spare) - 1e-6)

BF = {'2×4': 2*4/12, '2×6': 1, '2×8': 2*8/12, '2×10': 20/12, '2×12': 2}
SECTIONS = []
def sec(letter, name, note=''): SECTIONS.append((letter, name, note, []))
def lum(size, ft, n, grade, use, spare=0):
    SECTIONS[-1][3].append((size, f'{ft}′', grade, order(n, spare), 'pcs', use, order(n, spare)*ft, order(n, spare)*ft*BF[size]))
def item(size, length, grade, qty, unit, use): SECTIONS[-1][3].append((size, length, grade, qty, unit, use, None, None))

G2, G1, PT, ST = 'No. 2 or better', 'Doug fir-larch No. 1', 'Pressure-treated, ground contact', 'Stud grade or No. 2'
# ---- A: on the block ----
sec('A', 'Framing on the block walls', 'The house is 40′-0″ × 20′-0½″ outside, with block walls 8′ high.')
NS, EW = 480, 225.25
lum('2×8', 16, pack([(2, NS), (2, EW)], 16), PT, 'Sill plate on top of the block', .1)
bucks = [(14, 48), (14, 35), (2, 48), (2, 27), (6, 84), (3, 39), (4, 96.5), (2, 52)]
lum('2×8', 16, pack(bucks, 16), PT, 'Frames in the block openings: 8 windows, 3 doors, one 16′-1″ window', .08)
lum('2×8', 16, pack([(4, NS), (4, EW)], 16), G2, 'Double top plate of the short wall on the block', .06)
lum('2×8', 16, pack([(62, 8.25), (30, 19.5)], 16), G2, 'Short studs at 16″: 8¼″ (north, south) and 19½″ (east, west)', .1)
# ---- B: second floor ----
sec('B', 'Second floor', 'Joists at 12″ on center, clear span about 18′-10″.')
lum('2×12', 20, 37 + 2, G1, 'Joists, 19′-9½″: 29 at 12″, 8 doubled up at the stair, 2 under the patio wall', .03)
lum('2×12', 16, 11, G1, 'Short joists at the stair opening, 15′-4″')
lum('2×12', 12, 6, G1, 'Headers at the stair opening, 10′-4″')
lum('2×12', 20, 4, G2, 'Rim boards, north and south')
# ---- C: walls ----
sec('C', 'Second-floor outside walls', '2×6 at 16″ on center, 9′ plate height. Includes the wall to the screened patio.')
full = 18 + 19 + 8 + 8 + 10 + 8                        # north, south, patio north, south and west; corners
jacks = 20 + 6 + 6 + 4 + 4                              # patio screens, north, south, east, patio wall
lum('2×6', 9, full + jacks, ST, 'Wall studs and jack studs. 104⅝″ precut studs are fine', .08)
lum('2×6', 10, 4 + 3, G2, 'Full-height gable studs, east and patio walls', .1)
lum('2×6', 12, 3 + 5, G2, 'Full-height gable studs', .1)
lum('2×6', 14, 6 + 6, G2, 'Full-height gable studs', .1)
plates = [(6, 330), (2, 227.5), (6, 150), (3, 227.5)]
lum('2×6', 16, pack(plates, 16), G2, 'Bottom plates and double top plates', .08)
lum('2×6', 12, 6, G2, 'Sloped plates at the three gables, about 10′-5″', .1)
short = [(2, 57), (2, 57), (5, 21), (2, 7.8), (1, 51), (4, 33), (1, 13.8), (6, 21), (1, 21.8), (1, 29.8), (1, 37.8), (1, 45.8), (1, 53.8), (1, 61.8),
         (1, 41.8), (1, 49.8), (1, 53.6), (1, 45.6), (30, 37), (12, 13.5), (3, 12), (2, 58.6)]
sills = [(4, 48), (2, 48), (2, 36), (2, 30), (1, 36), (2, 36), (6, 42.7), (4, 50), (2, 92), (2, 103)]
over = [(55, 7.8)]                                      # over the headers under the eaves
lum('2×6', 12, pack(short + sills + over, 12), G2, 'Sills, short studs, knee walls, screen frames and the raised patio door sill', .08)
lum('2×6', 12, pack([(3*13, 14.5)], 12), G2, 'Blocking halfway up the tall gable walls', .1)
lum('2×8', 12, pack([(3*n, L) for n, L in [(4, 51), (2, 33), (2, 39), (2, 39), (6, 45.7), (4, 53)]], 12), G2, 'Headers over windows, patio door and patio screens, three boards thick', .08)
# ---- D: roof ----
sec('D', 'Roof', '6-in-12 gable, 43′ along the ridge with 18″ gable overhangs, 36″ eaves. Rafters at 16″ on center.')
lum('2×12', 16, 66, G2, 'Rafters, 14′-7″ along the slope: 58 common, 4 at the end walls (ripped to 7¾″), 4 at the overhangs', .04)
lum('2×12', 16, 6, G2, 'Doubled rafters and headers round two 2′ × 4′ skylights')
lum('2×10', 12, pack([(60, 14.5)], 12), G2, 'Blocking between rafters at the eaves, 14½″', .1)
lum('2×4', 14, pack([(16, 32.5), (16, 31)], 14), G2, 'Ladder framing for the gable overhangs, 32 pieces about 32″', .1)
lum('2×6', 14, 2, G2, 'Skylight curbs')
lum('2×8', 16, pack([(2, 516), (4, 180)], 16), G2, 'Fascia backing, eaves and gables', .05)
lum('2×4', 16, 12, G2, 'Temporary wall and roof bracing')
# ---- E: engineered ----
sec('E', 'Engineered lumber', '⚠ BUDGET SIZES. The engineer has not sized these. Please price them separately so they can be changed.')
item('Glulam ridge beam, 5⅛″ × 16½″', '20′', '24F-V4 or equal', 1, 'pc', 'West part. Exposed ends need an outdoor-rated finish')
item('Glulam ridge beam, 5⅛″ × 16½″', '24′', '24F-V4 or equal', 1, 'pc', 'East part, spanning about 21′. The two meet over a post. Please also quote one 44′ length')
item('Engineered post, 5¼″ × 5¼″', '14′', 'PSL or equal', 3, 'pcs', 'Under the ridge in the west, patio and east walls')
item('Engineered post, 3½″ × 5¼″', '14′', 'PSL or equal', 1, 'pc', 'Under the ridge in the wall beside bath 2')
item('Engineered post, 5¼″ × 5¼″', '10′', 'PSL or equal', 2, 'pcs', 'First floor, below the two middle ridge posts')
# ---- F: sheathing ----
roof = 2*(156.25*math.hypot(12, 6)/12)*43/12
wall_out, wall_patio = 1238, 374
floor = 480*240.5/144 - 124*44/144
PLY = [
 ('Roof sheathing', '⅝″ (19/32)', 'CDX plywood, exposure 1, 40/20', roof, 45, 'Laid across the rafters: three full rows and a ripped row on each side'),
 ('Wall sheathing', '½″ (15/32)', 'CDX plywood, exposure 1, 32/16', wall_out + wall_patio, 58, f'{wall_out:,} sq ft outside, from the top of the block to the roof, and {wall_patio} sq ft inside the screened patio'),
 ('Subfloor', '¾″ (23/32)', 'Tongue-and-groove, 24 on center rated', floor, 28, 'Whole second floor including the screened patio, less the stair opening'),
]
# ---- G: hardware ----
sec('G', 'Connectors and supplies', 'Optional: price only if you carry them. ⚠ The engineer confirms the connector types.')
item('Sloped rafter hangers for 2×12', '', 'Galvanized', 62, 'each', 'At the ridge beam')
item('Rafter ties to the wall plate', '', 'Galvanized', 62, 'each', 'One at each rafter, north and south walls')
item('Joist hangers for 2×12', '', 'Galvanized', 12, 'each', 'Stair opening')
item('Heavy hangers for a triple 2×12', '', 'Galvanized', 2, 'each', 'Stair opening header')
item('Sill seal foam, 7½″ wide', '', '', 120, 'ft', 'Between the block and the sill plate')
item('Plywood edge clips, ⅝″', '', '', 250, 'each', 'Roof sheathing')
item('Subfloor adhesive, 28 oz', '', '', 14, 'tubes', '')
item('House wrap, 9′ × 100′', '', 'With tape', 2, 'rolls', 'About 1,580 sq ft of wall')

if __name__ == '__main__':
    wb = Workbook(); ws = wb.active; ws.title = 'Lumber bid list'
    thin = Side(style='thin', color='B8BEC4'); edge = Border(top=thin, bottom=thin, left=thin, right=thin)
    dark, pale, inp = PatternFill('solid', fgColor='2F3B46'), PatternFill('solid', fgColor='E6EAEE'), PatternFill('solid', fgColor='FFF9DB')
    wrap = Alignment(wrap_text=True, vertical='center'); mid = Alignment(horizontal='center', vertical='center', wrap_text=True)
    for c, w in zip('ABCDEFGHIJ', [5.5, 29, 8, 26, 10, 7, 54, 11, 12, 13]): ws.column_dimensions[c].width = w
    r = 1
    def text(t, bold=False, size=10, h=None, color=None):
        global r
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=10); c = ws.cell(r, 1, t)
        c.font = Fnt(bold=bold, size=size, color=color); c.alignment = wrap
        if h: ws.row_dimensions[r].height = h
        r += 1
    text('Lumber and sheathing list for bid: house envelope', True, 16, 24)
    text('Second floor and roof on an existing 40′-0″ × 20′-0½″ block house. Materials only. Quantities already include cutting waste.', h=16)
    for a, b in [('Customer', 'Supplier'), ('Deliver to', 'Quoted by / date'), ('Phone or email', 'Price good until')]:
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6); ws.merge_cells(start_row=r, start_column=8, end_row=r, end_column=10)
        ws.cell(r, 1, a).font = Fnt(bold=True); ws.cell(r, 7, b).font = Fnt(bold=True); ws.cell(r, 7).alignment = Alignment(horizontal='right')
        for c in (3, 4, 5, 6, 8, 9, 10): ws.cell(r, c).border = Border(bottom=thin); ws.cell(r, c).fill = inp
        ws.row_dimensions[r].height = 18; r += 1
    text('Please quote kiln-dried lumber (treated lumber excepted). Spruce-pine-fir or hem-fir is fine where the grade says "No. 2 or better", except the 2×12 joists and rafters: Douglas fir-larch or an equal the engineer accepts. '
         'Fill in the yellow boxes; the totals add up by themselves. List any substitution beside the item.', h=30)
    heads = ['#', 'Item', 'Length', 'Grade or type', 'Quantity', 'Unit', 'Where it is used', 'Board feet', 'Unit price', 'Total']
    def header():
        global r
        for c, t in enumerate(heads, 1):
            x = ws.cell(r, c, t); x.font = Fnt(bold=True, color='FFFFFF'); x.fill = dark; x.alignment = mid; x.border = edge
        ws.row_dimensions[r].height = 17; r += 1
    def row(vals, h):
        global r
        for c, v in enumerate(vals, 1):
            x = ws.cell(r, c, v); x.border = edge; x.font = Fnt(size=11); x.alignment = mid if c in (1, 3, 5, 6, 8) else wrap
        ws.cell(r, 5).font = Fnt(bold=True, size=12); ws.cell(r, 8).number_format = '#,##0'; ws.cell(r, 9).fill = inp
        ws.cell(r, 9).number_format = ws.cell(r, 10).number_format = '"$"#,##0.00'; ws.row_dimensions[r].height = h; r += 1
    subs = []
    def total(name, a, z, bf=True):
        global r
        for c in range(1, 11): ws.cell(r, c).fill = pale; ws.cell(r, c).border = edge; ws.cell(r, c).font = Fnt(bold=True)
        ws.cell(r, 2, f'Total {name}'); ws.cell(r, 10, f'=IF(SUM(J{a}:J{z})=0,"",SUM(J{a}:J{z}))').number_format = '"$"#,##0.00'
        if bf: ws.cell(r, 8, f'=SUM(H{a}:H{z})').number_format = '#,##0'; ws.cell(r, 8).alignment = mid
        subs.append((name, r)); r += 2
    def tall(t, n): return 17 if len(t) <= n else 30
    def section(letter, name, note, rows, bf):
        global r
        text(f'{letter}.  {name}', True, 13, 20); text(note, h=16); header(); a = r
        for i, (size, L, grade, q, unit, use, lf, b) in enumerate(rows, 1):
            row([f'{letter}{i}', size, L, grade, q, unit, use, b, None, f'=IF(I{r}="","",E{r}*I{r})'], max(tall(use, 58), tall(size, 29), tall(grade, 27)))
        total(f'{letter}, {name.lower()}', a, r-1, bf)
    for L, n, note, rows in SECTIONS[:5]:
        if L in 'CE': ws.row_breaks.append(Break(id=r-1))
        section(L, n, note, rows, L != 'E')
    text('F.  Plywood sheathing', True, 13, 20); text('4′ × 8′ sheets, listed apart from the lumber. "Sheets to order" includes waste. Please also quote OSB as an alternate if it saves money.', h=16)
    global_heads = heads[:]; heads[7] = 'Net sq ft'; heads[4] = 'Sheets to order'; header(); ws.row_dimensions[r-1].height = 30; heads[:] = global_heads; a = r
    for i, (n, t, grade, sf, q, use) in enumerate(PLY, 1): row([f'F{i}', f'{n}, {t}', '4′ × 8′', grade, q, 'sheets', use, round(sf), None, f'=IF(I{r}="","",E{r}*I{r})'], 30)
    ws.cell(r, 5, f'=SUM(E{a}:E{r-1})').alignment = mid; total('F, plywood sheathing', a, r-1)
    ws.row_breaks.append(Break(id=r-1))
    L, n, note, rows = SECTIONS[5]; section(L, n, note, rows, False)
    text('Bid summary', True, 13, 20); a = r
    for name, k in subs + [('Delivery', None), ('Sales tax', None)]:
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=7); ws.cell(r, 1, name[0].upper()+name[1:] if k is None else f'Section {name}')
        ws.merge_cells(start_row=r, start_column=8, end_row=r, end_column=10); c = ws.cell(r, 8, f'=J{k}' if k else None); c.number_format = '"$"#,##0.00'; c.alignment = Alignment(horizontal='right')
        if k is None: c.fill = inp
        for q in range(1, 11): ws.cell(r, q).border = edge
        ws.row_dimensions[r].height = 16; r += 1
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=7); ws.merge_cells(start_row=r, start_column=8, end_row=r, end_column=10)
    ws.cell(r, 1, 'TOTAL BID').font = Fnt(bold=True, size=13); c = ws.cell(r, 8, f'=IF(SUM(H{a}:H{r-1})=0,"",SUM(H{a}:H{r-1}))'); c.font = Fnt(bold=True, size=13); c.number_format = '"$"#,##0.00'; c.alignment = Alignment(horizontal='right')
    for q in range(1, 11): ws.cell(r, q).border = edge; ws.cell(r, q).fill = pale
    ws.row_dimensions[r].height = 20; r += 2
    text('Not in this list: front porch and north door canopy, inside walls, stairs, siding, soffit boards, roofing, windows and doors, block work and the steel lintel over the 16′ window.', h=30)
    text('⚠ Quantities come from the design model, not stamped plans. An engineer still has to confirm sizes, grades and connectors, so please confirm the final order before cutting or shipping special-order items.', h=30)
    ws.row_breaks.append(Break(id=r-1))
    text('Lumber totals by size', True, 13, 20); text('For checking stock and ordering. These are the same boards as in sections A to D added together, NOT extra.', h=16)
    tot = OrderedDict()
    for _, _, _, rows in SECTIONS[:4]:
        for size, L, grade, q, unit, use, lf, b in rows:
            t = tot.setdefault((size, L, grade), [0, 0, 0]); t[0] += q; t[1] += lf; t[2] += b
    def small(vals, fill=None, bold=False, color=None):
        global r
        for c, v in zip((2, 3, 4, 5, 6), vals):
            x = ws.cell(r, c, v); x.border = edge; x.font = Fnt(bold=bold or c == 5, color=color); x.alignment = wrap if c in (2, 4) else mid
            if fill: x.fill = fill
        ws.row_dimensions[r].height = tall(str(vals[2]), 27); r += 1
    small(['Size', 'Length', 'Grade', 'Pieces', 'BF'], dark, True, 'FFFFFF')
    for (size, L, grade), (q, lf, b) in sorted(tot.items(), key=lambda t: (int(t[0][0][2:]), t[0][2], int(t[0][1][:-1]))): small([size, L, grade, q, round(b)])
    small(['All lumber', '', '', sum(t[0] for t in tot.values()), round(sum(t[2] for t in tot.values()))], pale, True)
    ws.page_setup.orientation = 'landscape'; ws.page_setup.paperSize = 1; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_area = f'A1:J{r}'
    ws.page_margins.left = ws.page_margins.right = .4; ws.page_margins.top = .45; ws.page_margins.bottom = .7
    ws.oddFooter.center.text = 'Lumber and sheathing list for bid · Page &P of &N'; ws.sheet_view.showGridLines = False
    wb.save(os.path.join(HERE, 'v12-lumber-bid.xlsx'))
    for L, n, _, rows in SECTIONS:
        print(L, n, round(sum(x[7] or 0 for x in rows)), 'bf')
        for x in rows: print('   ', x[3], x[4], x[0], x[1], '|', x[5])
    for p in PLY: print('F', p[4], 'sheets', p[0], round(p[3]), 'sq ft net', f'{p[4]*32/p[3]-1:.0%} waste')
