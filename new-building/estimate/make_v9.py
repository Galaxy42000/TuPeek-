"""Version 9 material cost estimate -> v9-materials.xlsx.  Run: python3 estimate/make_v9.py
Quantities are worked out from the numbers in rooms/building9.js, crawl9.js, heat9.js, grading.js and
roofFoam.js (feet unless marked). Prices are December 2026 budget figures, before sales tax."""
import math, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo

# ---- geometry ----------------------------------------------------------------------------------
L, W = 40.0, 240.5/12                       # outside of the block
PER_OUT = 2*(L + W)                         # around the block
PER_CL = PER_OUT - 4*7.625/12               # along the middle of the block
PER_FACE = 2*(L + W + 4*5.75/12)            # around the stone face
SLAB, TOP, OLD = -37.0, 120.0, 96.0         # finished floor to slab; to the top of the block; old wall height
WIN1 = [32]*7 + [24]; SF = (193, 52)        # first-floor windows (all 48 high) and the storefront
open1 = (sum(WIN1)*48 + SF[0]*SF[1] + 3*36*84)/144
BT = OLD + SLAB                             # top of the old block above the finished floor: 59 in.
over = (sum(WIN1)*29 + SF[0]*29 + 3*36*25)/144      # new openings above the old wall top
infill = (sum(WIN1)*37 + SF[0]*37 + 3*36*37)/144    # bottoms of the old openings, 37 in. each
# wood walls on the old block: 2x6 up to the second floor's joists, which sit on them (platform framing)
gaps = sum(WIN1) + SF[0] + 3*36                     # widths of the first-floor openings, in.
studs1 = PER_OUT*12/16 - gaps/16 + 12 + 4*12 + 20   # at 16 in., corners, king and jack studs, short ones over headers
stud_len = TOP - 11.25 - BT - 4.5                   # 45 1/4 in.: two from an 8 ft board
wood_out = PER_OUT*(124 - BT)/12 - over             # sheathing, up to the second-floor wall
wood_in = PER_OUT*(TOP - BT)/12 - over              # batts, edge of the floor included
stone = PER_FACE*(124+5)/12 - open1
foam_up = PER_OUT*(124.75)/12 - open1       # polyiso, 12 in. above the ground and up
foam_dn = PER_OUT*(68.25)/12 - 7            # XPS, down to the footing
SL = math.hypot(12, 8)/12                   # roof slope factor
slope = (120.25+24)/12*SL; roof = 2*slope*43
porch_roof = 38*6*math.hypot(12, 3)/12
in_roof = 2*(120.25/12*SL)*27.5             # over the heated rooms
patio_ceil = 2*(120.25/12*SL)*12.5
plate = 243.8
up = (plate-126)/12; gable = W*(120.25*8/12/12)/2
open2 = (30*30 + 2*48*72 + 2*36*60 + 30*30 + 2*48*72)/144
screens = (6*42.67*66 + 4*50*66 + 2*96*64/2)/144
patio_wall_op = (36*30 + 36*84)/144
siding = 2*(L+W)*up + 2*gable - open2 - screens
patio_face = 19*9 + 19*6.33/2 - patio_wall_op + 45*3
wall_ins = (2*27.5 + 2*W)*(plate-121.5)/12 + 2*gable - open2 - patio_wall_op
floor_in = 38.73*18.77
hole = 124*44/144
oak = (138 + 563 - 60) + (124 + 124 + 94 + 40)
bath_tile = 57.8 + 59
dw_ceil = (floor_in - hole) + in_roof
dw_wall = (30.8*18 - 105 + 40) + (26.4*18 + 2*(19*9 + 19*6.3/2) - open2 - patio_wall_op) + (26.4*2*13.4 + 4*12*12 + 6.6*2*11 - 150) + 86
cmu_in = 2*(38.73+18.77)*9 - open1         # inside face of the first-floor outside walls
drywall = dw_ceil + dw_wall + cmu_in
dig_h = (77-12.75)/12

C, E, A = 'Online price', 'My estimate', 'Allowance'
S = []  # (section, [(item, measured, waste, unit, price, basis, note)])
def sec(name, rows): S.append((name, rows))

sec('1. First-floor outside walls', [
 ('Concrete block, 8×8×16, for the old openings', infill*1.125, .08, 'each', 2.75, C, f'{infill:,.0f} sq ft: fills the bottom 37″ of the old window and door openings, which move up with the floor. No new block goes on top of the 8′ walls'),
 ('Mortar, type S, 80 lb', infill*1.125/12.5+4, .1, 'bag', 13, E, 'About 12 blocks a bag, and repairs along the top of the old wall'),
 ('Grout for the block cells', 5.3, .1, 'cu yd', 195, E, '⚠ Engineer to design. Upright cells about every 4′ and beside openings, the top course, and round the first floor\'s anchors'),
 ('Rebar, #5, 20′', 24, .08, 'each', 15, E, 'Upright bars in the old block, so it can hold the wood wall against wind'),
 ('Epoxy and dowels into the footing', 54, 0, 'each', 9, E, 'One for each upright bar'),
 ('Lintel over the crawl space door', 5, .05, 'ft', 24, E, 'The windows and doors now have wood headers, above the block'),
 ('Sill plate, pressure-treated 2×6×16', (PER_OUT-gaps/12)/16, .1, 'each', 19, E, 'On top of the old block, 4′-11″ above the new floor, with a foam sill seal'),
 ('Anchor bolts, ⅝″, for the sill plate', 56, .05, 'each', 6, E, 'About every 32″ and beside each opening, set in grout. ⚠ Engineer to space them'),
 ('Studs, 2×6×8', studs1/2, .1, 'each', 8.5, E, f'At 16″. Each board makes two {int(stud_len)}¼″ studs: the wood wall is 4′-2″ high, up to the second-floor joists'),
 ('Top plates, 2×6×16', 2*PER_OUT/16, .08, 'each', 18, E, 'Two all round'),
 ('Headers, 2×10×16', (sum(WIN1)+3*36+11*6)/12*3/16, .1, 'each', 32, E, 'Three-ply, over 8 windows and 3 doors'),
 ('Kitchen window header, LVL 1¾″ × 16″ × 18′', 4, 0, 'each', 235, A, '⚠ Engineer to size: it carries wall and roof over a 16′ opening. Takes the place of a steel lintel'),
 ('Wall sheathing, ½″ plywood, 4×8, first floor', wood_out/32, .12, 'sheet', 29, E, f'{wood_out:,.0f} sq ft, from the block up past the edge of the second floor'),
 ('Hold-downs, straps and plate ties', 1, 0, 'set', 650, E, '⚠ Engineer to design'),
 ('Furring to bring block and studs in line, inside', cmu_in/1.33, .1, 'ft', .95, E, 'The block is about 1⅝″ thicker than the wood wall, so strips even them out behind the drywall'),
])
sec('2. Raised first floor', [
 ('Joists, 2×6×14, Douglas fir No. 2', 54, .06, 'each', 14, E, 'At 16″, three 6′-3″ spans, two to a board; doubled at the hatch, return air and stair'),
 ('Beams, 4×6×16, Douglas fir No. 2', 5, 0, 'each', 42, E, 'Two lines, 40′ each'),
 ('Ledgers, pressure-treated 2×6×16', 5, 0, 'each', 19, E, 'North and south walls'),
 ('Posts, pressure-treated 4×4×8', 5, 0, 'each', 14, E, '17 short posts'),
 ('Concrete mix for piers, 80 lb', 19, .1, 'bag', 6.5, E, '17 piers, 12″ × 12″ × 8″'),
 ('Post bases and caps, pairs', 17, 0, 'pair', 32, E, 'Galvanized'),
 ('Joist hangers, 2×6', 216, .03, 'each', 1.95, E, 'LUS26 or equal'),
 ('Ledger anchors, ⅝″', 30, .05, 'each', 8, E, 'At 32″, with epoxy'),
 ('Subfloor, ¾″ tongue-and-groove, 4×8', floor_in/32, .1, 'sheet', 55, C, f'{floor_in:,.0f} sq ft'),
 ('Vapor barrier, 10 mil, with seam tape', 800, .1, 'sq ft', .22, E, 'Over the old slab, turned up the walls'),
 ('Slab crack repair and sealer', 1, 0, 'set', 250, A, ''),
 ('Crawl space door, insulated, 3′-0″ × 2′-4″', 1, 0, 'each', 650, E, ''),
 ('Floor hatch, insulated', 1, 0, 'each', 250, E, 'Under the stair'),
])
sec('3. Second floor framing', [
 ('Joists, 2×12×20, Douglas fir No. 1', 50, .04, 'each', 74, C, 'At 12″. Includes the four-ply trimmers and three-ply headers at the stair. No. 1 grade is often a special order'),
 ('Rim boards, 2×12×16', PER_OUT/16, .08, 'each', 43, C, 'Round the edge of the floor. The joists sit on the wood walls, so there are no ledgers or anchors into block'),
 ('Joist hangers, 2×12', 12, 0, 'each', 4.5, E, 'At the stair opening only'),
 ('Heavy hangers at the stair opening', 4, 0, 'each', 45, E, ''),
 ('Subfloor, ¾″ tongue-and-groove, 4×8', (floor_in-hole)/32, .1, 'sheet', 55, C, f'{floor_in-hole:,.0f} sq ft, stair opening left out'),
 ('LVL beam, 1¾″ × 11⅞″ × 22′', 1, 0, 'each', 185, E, 'Edge of the hall\'s dropped ceiling'),
 ('Subfloor adhesive and screws, both floors', 1, 0, 'set', 420, E, ''),
])
sec('4. Walls and roof framing', [
 ('Studs, 2×6×10', 118, .1, 'each', 11, E, 'Second-floor outside walls, patio posts and knee walls'),
 ('Studs, 2×6×16, gable walls', 38, .1, 'each', 18, E, ''),
 ('Plates, 2×6×16', 27, .08, 'each', 18, E, ''),
 ('Studs, 2×4×10, inside walls and framing', 140, .1, 'each', 7, E, 'Includes the gable overhang ladders, chases and dropped ceiling'),
 ('Studs and plates, 2×4×16', 41, .1, 'each', 11.5, E, ''),
 ('Rafters and headers, 2×10×16', 88, .06, 'each', 32, E, 'Rafters at 16″, outside rafters, skylight framing and window headers'),
 ('Ridge beam, glulam 5⅛″ × 11⅞″', 43, .03, 'ft', 34, E, '⚠ Engineer to confirm the beam and its posts'),
 ('Ridge beam posts, engineered 5¼″', 45, 0, 'ft', 16, E, 'Carried down through both floors'),
 ('Wall sheathing, ½″ plywood, 4×8', siding/32, .12, 'sheet', 29, E, f'{siding:,.0f} sq ft'),
 ('Roof sheathing, ⅝″ plywood, 4×8', (roof+porch_roof)/32, .1, 'sheet', 38, C, f'Main roof {roof:,.0f} sq ft and porch roof {porch_roof:,.0f} sq ft'),
 ('Rafter hangers, ties and straps', 1, 0, 'set', 1400, E, '62 ridge hangers, 62 hurricane ties, overhang and post hardware'),
 ('Nails, screws and structural screws', 1, 0, 'set', 900, A, ''),
 ('House wrap and tape', siding+wood_out, .15, 'sq ft', .28, E, 'All the wood walls'),
])
sec('5. Roofing', [
 ('Standing-seam steel panels, 24 gauge, black', roof+porch_roof, .1, 'sq ft', 4.25, C, 'Painted finish, with clips and screws'),
 ('Ridge, edge, eave and wall trim', 263, .1, 'ft', 7.5, E, ''),
 ('Ice and water barrier', 2*43*6+porch_roof, .1, 'sq ft', .75, E, '6′ up from both eaves, and the whole porch roof'),
 ('Synthetic underlayment', roof-516, .1, 'sq ft', .16, E, ''),
 ('Ridge vent and eave vents', 129, .05, 'ft', 4.5, E, ''),
 ('Skylights, 2′ × 4′, curb-mounted', 2, 0, 'each', 310, C, 'Fixed, laminated low-E glass, 22½″ × 46½″. Bedrooms 2 and 3. $310 at one online store'),
 ('Skylight curbs and metal flashing', 2, 0, 'set', 230, E, 'Velux makes no metal-roof flashing kit for curb-mounted skylights, so the roofer bends it from the roof metal'),
 ('Fascia, 2×8 with metal cover', 144, .1, 'ft', 7, E, ''),
 ('Gutters, 6″ K-style seamless aluminum, black', 2*43, .05, 'ft', 4.5, E, 'North and south eaves of the main roof, both falling to the east end. None on the porch roof or canopy'),
 ('Gutter guards, 6″', 2*43, .05, 'ft', 9, E, '⚠ Sold through the company’s own installers and no price is published. Similar 6″ mesh guards sell for about $3 to $5.50 a foot'),
 ('Downspouts, 3″ × 4″ aluminum, black', 2*22, .1, 'ft', 5, E, 'Two, down the east wall, one at each corner'),
 ('Gutter hangers, end caps, elbows, straps and sealant', 1, 0, 'set', 290, E, 'Hidden hangers every 16″ and ten elbows'),
 ('Buried pipe for the downspouts, 4″, and stone pads', 27, .1, 'ft', 6, E, 'Solid pipe from each downspout to the foot of the east bank'),
 ('Snow guards', 1, 0, 'set', 500, A, 'Over the porch and the north door'),
])
sec('6. Insulation', [
 ('Air and water coating on the block', foam_up+PER_OUT*.75-wood_out, .1, 'sq ft', 1.0, E, ''),
 ('Polyiso foam, 1½″ foil-faced, 4×8 (outside walls)', 2*foam_up/32, .1, 'sheet', 36, E, f'Two layers on {foam_up:,.0f} sq ft'),
 ('XPS foam, 1½″, 4×8 (near and below the ground)', 2*foam_dn/32, .1, 'sheet', 44, E, f'Two layers on {foam_dn:,.0f} sq ft, down to the footing. ⚠ Depth of the footing not known'),
 ('Furring, pressure-treated 1×4', 1200, .1, 'ft', .85, E, 'Every 16″ and round each opening'),
 ('Long screws through the foam into block and studs', 900, .1, 'each', 1.15, E, '⚠ Engineer to confirm size and spacing'),
 ('Foam tape, canned foam, insect screen, termite strip cover', 1, 0, 'set', 950, E, ''),
 ('Roof batts, R-30 high density', in_roof, .08, 'sq ft', 1.5, E, 'Between the rafters over the heated rooms'),
 ('Polyiso foam, 1½″, 4×8 (under the rafters)', in_roof/32, .1, 'sheet', 36, E, ''),
 ('Polyiso foam, 2″, 4×8 (under the rafters)', in_roof/32, .1, 'sheet', 44, C, ''),
 ('Strapping, 1×3, and long screws', 500, .1, 'ft', .95, E, ''),
 ('Wall batts, R-21', wall_ins+wood_in, .08, 'sq ft', 1.05, E, 'Second-floor outside walls, and the wood part of the first-floor walls behind the 3″ of foam'),
 ('Floor batts, R-38, under the patio', 235, .08, 'sq ft', 1.75, E, 'Over the heated rooms below'),
 ('Sound batts for bath walls and pipes', 300, .05, 'sq ft', .95, E, ''),
 ('Sealants and vent baffles', 1, 0, 'set', 450, A, ''),
])
sec('7. Stone, siding and soffits', [
 ('Thin stacked stone, flat pieces', stone-32, .1, 'sq ft', 9.5, C, f'{stone:,.0f} sq ft of wall, from just above the ground to the top of the porch roof. The largest single choice in the estimate: $6 to $14 is common'),
 ('Thin stone, corner pieces', 43, .1, 'ft', 17.5, C, 'Four outside corners'),
 ('Cement board, ½″, 3×5', stone/15, .1, 'sheet', 17, E, ''),
 ('Polymer mortar for the stone, 50 lb', stone/25, .1, 'bag', 42, E, ''),
 ('Cement board screws and seam tape', 1, 0, 'set', 320, E, ''),
 ('Stone cap and sloped flashing on top', PER_FACE, .08, 'ft', 20, E, 'Where the stone meets the siding'),
 ('Metal siding, grey, hidden fasteners', siding+patio_face, .12, 'sq ft', 4.25, C, f'{siding:,.0f} sq ft outside and {patio_face:,.0f} sq ft inside the patio'),
 ('Siding corners and trim', 420, .1, 'ft', 5, E, ''),
 ('Cedar tongue-and-groove, soffits and ceilings', 259+228+patio_ceil, .12, 'sq ft', 6.75, E, 'Roof overhangs, porch ceiling and patio ceiling'),
 ('Clear finish for the cedar', 1, 0, 'set', 380, E, ''),
])
KQ = 'Installers quote about $725 to $1,500 a window with labor for this line; no price for the window alone is published. Get a dealer quote'
sec('8. Windows and outside doors', [
 ('Windows, 32″ × 48″', 7, 0, 'each', 950, E, f'N1, N2, S1, S3, S4, W1, W2. {KQ}'),
 ('Window, 24″ × 48″', 1, 0, 'each', 850, E, 'S2'),
 ('Windows, 48″ × 72″', 4, 0, 'each', 1800, E, 'U1, U2, U6, U11: bedrooms 2 and 3. They have to open wide enough to climb out of'),
 ('Windows, 36″ × 60″', 2, 0, 'each', 1250, E, 'U4, U9'),
 ('Windows, 30″ × 30″', 2, 0, 'each', 700, E, 'U3, U5. U3 has obscure glass'),
 ('Window, 36″ × 30″', 1, 0, 'each', 750, E, 'U8, to the patio, obscure glass'),
 ('Kitchen window, four units, each 4′-0″ × 4′-4″', 4, 0, 'each', 1150, E, 'SF. The largest unit Kolbe ships is 114″ × 101″, so the 16′-1″ opening is four fixed units joined on site, as drawn. ⚠ Kolbe to confirm the joints'),
 ('Joining kit and reinforcing for the kitchen window', 1, 0, 'set', 600, A, ''),
 ('Glass doors, 3′ × 7′, fiberglass', 4, 0, 'each', 2900, E, 'D1, D3, D4 and U7. Forgent has no entry door: these are its swinging patio doors. ⚠ Ask the dealer about the 7′ height, a key lock outside, and U7, which swings out'),
 ('Door handles, locks and hinges', 4, 0, 'set', 300, E, ''),
 ('Patio screens in aluminum frames', screens, .05, 'sq ft', 15, E, '10 panels and the 2 triangles in the gable. Not a Forgent product'),
 ('Deep window and door frames, sills', 210, .1, 'ft', 11, E, 'To reach across the foam and stone on the first floor'),
 ('Flashing tape and sealant', 1, 0, 'set', 520, E, ''),
])
sec('9. Porch, canopy and grading', [
 ('Cedar posts, 8×8×10', 4, 0, 'each', 290, E, ''),
 ('Porch beam, glulam', 38, .05, 'ft', 22, E, '⚠ Engineer to size'),
 ('Porch rafters and ledger, 2×8×8', 36, .06, 'each', 11, E, ''),
 ('Porch footings: forms, concrete, post bases', 4, 0, 'each', 150, E, 'Below frost'),
 ('North door canopy, steel with cedar slats', 1, 0, 'each', 2300, A, '7′ × 3′. Made to order'),
 ('Fill dirt, delivered', 120, .2, 'cu yd', 28, C, '⚠ Assumes flat ground 4″ below the slab. Have the levels measured'),
 ('Stone pavers, porch and north stoop', 243, .1, 'sq ft', 9.5, E, ''),
 ('Crushed stone base and edging', 12, .1, 'ton', 48, E, ''),
 ('Stone step slabs, 4′ wide', 4, 0, 'each', 260, E, 'West steps only. The steps down the bank on the north side are not included'),
 ('Step handrail, black steel', 1, 0, 'each', 480, E, 'West steps only'),
 ('Wall stone beside the crawl space door', 3, .1, 'ton', 320, E, 'Two low walls'),
])
sec('10. Below-ground waterproofing', [
 ('Waterproof membrane, 60 mil', PER_OUT*6.6, .12, 'sq ft', 1.35, E, 'Buried block and over the footing'),
 ('Primer and edge sealant', 1, 0, 'set', 380, E, ''),
 ('Dimpled drainage board with fabric', PER_FACE*dig_h, .1, 'sq ft', 1.1, E, ''),
 ('Drain pipe, 4″, and fittings', 170, .05, 'ft', 2.4, E, 'Round the footing, and 40′ to where it empties'),
 ('Washed stone for the drain', 8, .15, 'ton', 48, E, ''),
 ('Filter fabric', 700, .1, 'sq ft', .2, E, ''),
])
sec('11. Drywall, paint, inside doors and stair', [
 ('Drywall, 4×8', drywall/32, .12, 'sheet', 17.5, E, f'{drywall:,.0f} sq ft: all ceilings and walls, the inside of the first-floor block included. Moisture-resistant in the baths'),
 ('Joint compound, tape, corner bead, screws', drywall, 0, 'sq ft', .16, E, ''),
 ('Primer and paint', drywall, .05, 'sq ft', .22, E, 'One coat primer, two coats paint'),
 ('Swing doors with frames, solid flat slab', 3, 0, 'each', 340, E, ''),
 ('Pocket doors with frame kits', 4, 0, 'each', 480, E, ''),
 ('Levers and pulls', 7, 0, 'each', 60, E, ''),
 ('Window returns and trim', 1, 0, 'set', 650, E, 'The design has no baseboard'),
 ('Stair: steel stringers, oak treads, handrail', 1, 0, 'each', 6000, A, '16 risers, 3′-7″ wide, open risers with safety bars. Made to order'),
 ('Glass guards at the stair opening', 14, 0, 'ft', 210, E, '42″ high'),
])
sec('12. Flooring and tile', [
 ('White oak flooring, 7″ wide', oak, .1, 'sq ft', 8.5, C, 'Both floors except the baths. Narrow unfinished oak starts near $3.50'),
 ('Flooring paper, nails and adhesive', oak, .05, 'sq ft', .55, E, ''),
 ('Floor tile, both baths', bath_tile, .12, 'sq ft', 7, E, ''),
 ('Shower wall tile', 136, .15, 'sq ft', 8, E, ''),
 ('Tile backer, waterproofing, mortar, grout', bath_tile+136, .1, 'sq ft', 4.5, E, ''),
 ('Patio pavers, porcelain, on pedestals', 228, .1, 'sq ft', 9, E, ''),
 ('Patio waterproof membrane and drains', 235, .15, 'sq ft', 4, E, '⚠ It works as a roof over rooms below, so the detail matters'),
])
sec('13. Kitchen', [
 ('Base cabinets, natural maple', 32, 0, 'ft', 360, C, 'Three sides and the island. Mid-range semi-custom'),
 ('Upper cabinets, natural maple', 7.2, 0, 'ft', 260, C, 'North wall only'),
 ('Refrigerator panels, fillers and handles', 1, 0, 'set', 850, E, ''),
 ('Quartz counters, cut and finished', 106, 0, 'sq ft', 78, C, 'Counters, island top and its two waterfall ends. Usually sold with fitting included'),
 ('Backsplash tile', 25, .15, 'sq ft', 10, E, ''),
 ('Sink, faucet and disposal', 1, 0, 'set', 850, E, ''),
])
sec('14. Appliances', [
 ('Refrigerator, 36″', 1, 0, 'each', 2600, E, ''),
 ('Induction cooktop, 36″', 1, 0, 'each', 1800, E, ''),
 ('Downdraft vent', 1, 0, 'each', 1400, E, ''),
 ('Wall oven or under-counter oven', 1, 0, 'each', 1700, A, 'The plan shows a cooktop but no oven, so I added one'),
 ('Dishwasher', 1, 0, 'each', 900, E, ''),
 ('Washer and dryer', 1, 0, 'set', 2000, E, ''),
])
sec('15. Bathrooms and closets', [
 ('Corner shower base and glass, bath 1', 1, 0, 'each', 1300, E, ''),
 ('Shower base and glass, bath 2, 5′ × 3′', 1, 0, 'each', 1600, E, ''),
 ('Shower valves and trim', 2, 0, 'each', 420, E, ''),
 ('Toilets', 2, 0, 'each', 360, E, ''),
 ('Vanities with tops, 40″ and 36″', 2, 0, 'each', 900, E, ''),
 ('Vanity faucets and drains', 2, 0, 'each', 210, E, ''),
 ('Mirrors, towel bars and accessories', 2, 0, 'set', 320, E, ''),
 ('Bath fans with ducts and wall caps', 2, 0, 'each', 230, E, ''),
 ('Built-in closets', 15.7, 0, 'ft', 280, E, 'Bedroom 1 closet and the wardrobes in bedrooms 2 and 3'),
 ('Laundry counter and shelf', 1, 0, 'each', 320, E, ''),
])
sec('16. Plumbing and propane', [
 ('Drain pipe, PVC, 3″ and 4″', 65+13, .15, 'ft', 4.2, E, 'To the existing sewer connection'),
 ('Septic system changes', 1, 0, 'set', 0, 'Not priced yet', 'The septic system is there now and will need changes. The details are still to be worked out, so nothing is in the total for it'),
 ('Drain and vent pipe, PVC, 1½″ and 2″', 74+23, .15, 'ft', 2.4, E, ''),
 ('Drain fittings, hangers, traps, cleanouts, vents', 1, 0, 'set', 900, E, ''),
 ('Water pipe, PEX, with fittings', 550, .1, 'ft', 1.1, E, ''),
 ('Hot and cold manifold, shutoffs, main valve', 1, 0, 'set', 650, E, ''),
 ('Pipe insulation', 1, 0, 'set', 180, E, ''),
 ('Tankless water heater, propane, condensing', 1, 0, 'each', 1700, C, '180,000 BTU/h. Listed at $1,702 online'),
 ('Water heater vent, drain and valve kit', 1, 0, 'set', 380, E, ''),
 ('Outside faucets, washer box', 1, 0, 'set', 170, E, ''),
 ('Propane pipe and fittings', 110, .1, 'ft', 9, E, ''),
 ('Propane tanks, 120 gal, with regulators and pad', 2, 0, 'each', 1000, E, 'Suppliers often lend or lease these'),
])
sec('17. Heating and cooling', [
 ('Heat pump, 2-ton cold-climate, with two ducted air handlers', 1, 0, 'set', 7200, C, 'A similar set with three ducted units sells online for about $8,400'),
 ('Refrigerant lines, covers and wiring', 1, 0, 'set', 650, E, ''),
 ('Ducts, plenums and duct insulation', 1, 0, 'set', 2100, E, 'First floor in the crawl space, second floor over the hall'),
 ('Registers and return grilles', 14, 0, 'each', 28, E, ''),
 ('Outdoor stand, drain pumps, hanging hardware', 1, 0, 'set', 480, E, ''),
 ('Thermostats', 2, 0, 'each', 220, E, ''),
 ('Backup propane stove, 20,000 BTU/h', 1, 0, 'each', 2400, E, ''),
 ('Stove vent kit', 1, 0, 'each', 380, E, ''),
 ('Heated floor mats and controls, both baths', 2, 0, 'each', 390, E, ''),
])
sec('18. Electrical', [
 ('Main panel, 200 amp, and feed from the existing meter', 1, 0, 'set', 850, E, '⚠ Assumes the existing meter base is rated for 200 amps'),
 ('Breakers, with arc-fault and ground-fault', 22, 0, 'each', 52, E, ''),
 ('Cable and boxes', 1, 0, 'set', 2600, A, 'Wiring is not drawn for version 9: priced from the floor area'),
 ('Outlets, switches, dimmers and plates', 95, 0, 'each', 9, A, ''),
 ('LED ceiling lights, thin type', 45, 0, 'each', 27, A, 'Surface type upstairs, so the roof foam is not cut'),
 ('Porch and canopy LED lights, outside rated', 14, 0, 'each', 32, A, ''),
 ('Island pendants', 3, 0, 'each', 170, E, ''),
 ('Under-cabinet, stair tread and vanity lighting', 1, 0, 'set', 850, A, ''),
 ('Smoke and carbon monoxide alarms', 7, 0, 'each', 48, E, ''),
 ('Outside outlets, heat pump disconnect, grounding', 1, 0, 'set', 380, E, ''),
 ('Internet and doorbell wiring', 1, 0, 'set', 280, A, ''),
])

# ---- brands: item -> (brand, product, 'you' = the owner's choice or 'me' = a suggestion, plan marks) ----
KW = 'Forgent Series'; MID = ', Midnight outside'
BRANDS = {
 'Windows, 32″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'N1 N2 S1 S3 S4 W1 W2'),
 'Window, 24″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'S2'),
 'Windows, 48″ × 72″': ('Kolbe', KW+' casement pair'+MID, 'you', 'U1 U2 U6 U11'),
 'Windows, 36″ × 60″': ('Kolbe', KW+' double hung'+MID, 'you', 'U4 U9'),
 'Windows, 30″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U3 U5'),
 'Window, 36″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U8'),
 'Kitchen window, four units, each 4′-0″ × 4′-4″': ('Kolbe', KW+' direct set'+MID, 'you', 'SF'),
 'Joining kit and reinforcing for the kitchen window': ('Kolbe', KW, 'you', ''),
 'Glass doors, 3′ × 7′, fiberglass': ('Kolbe', KW+' swinging patio door'+MID, 'you', 'D1 D3 D4 U7'),
 'Door handles, locks and hinges': ('Kolbe', 'hardware to match the Forgent doors', 'you', ''),
 'Skylights, 2′ × 4′, curb-mounted': ('Velux', 'FCM 2246, fixed curb mount', 'you', 'Skylight_1 Skylight_2'),
 'Gutters, 6″ K-style seamless aluminum, black': ('', '', '', 'Gutter_(north) Gutter_(south)'),
 'Gutter guards, 6″': ('The Brothers That Just Do Gutters', '6-ONE-18-GUARD', 'you', 'Gutter_guard_(north) Gutter_guard_(south)'),
 'Downspouts, 3″ × 4″ aluminum, black': ('', '', '', 'Downspout_(north-east) Downspout_(south-east)'),
 'Buried pipe for the downspouts, 4″, and stone pads': ('', '', '', 'Downspout_outlet_(north-east) Downspout_outlet_(south-east)'),
 'Subfloor, ¾″ tongue-and-groove, 4×8': ('Huber', 'AdvanTech', 'me', ''),
 'Joist hangers, 2×6': ('Simpson Strong-Tie', 'LUS26', 'me', ''),
 'Joist hangers, 2×12': ('Simpson Strong-Tie', 'LUS210', 'me', ''),
 'Rafter hangers, ties and straps': ('Simpson Strong-Tie', '', 'me', ''),
 'Thin stone, corner pieces': ('Eldorado Stone', 'Stacked Stone', 'me', ''),
 'Thin stacked stone, flat pieces': ('Eldorado Stone', 'Stacked Stone', 'me', ''),
 'Tankless water heater, propane, condensing': ('Rinnai', 'RU180i', 'me', 'Water_heater'),
 'Heat pump, 2-ton cold-climate, with two ducted air handlers': ('Mitsubishi Electric', 'Hyper-Heat, 24,000 BTU/h', 'me', 'Heat_pump'),
}
names = [row[0] for _, rows in S for row in rows]
assert all(k in names for k in BRANDS), [k for k in BRANDS if k not in names]

# ---- the viewer's list (js/materialsPanel.js) ----------------------------------------------------
# An item's id is its section number and its name: people's saved changes are kept by it, so don't
# rename an item without need.
import json, re, unicodedata
slug = lambda t: re.sub('[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t).lower().replace('⅝', '5-8').replace('¾', '3-4').replace('½', '1-2')).strip('-')[:60]
data, seen = [], set()
for name, rows in S:
    n, title = name.split('. ', 1); items = []
    for item, q, w, unit, price, basis, note in rows:
        b = BRANDS.get(item, ('', '', '', '')); iid = f'{slug(title)[:14].strip("-")}-{slug(item)}'; assert iid not in seen, iid; seen.add(iid)
        items.append(dict(id=iid, name=item, brand=b[0], product=b[1], by=b[2], marks=[m.replace('_', ' ') for m in b[3].split()],
            qty=math.ceil(round(round(q, 1)*(1+w), 2)), unit=unit, price=price, basis=basis, measured=round(q, 1), waste=w, note=note))
    data.append(dict(id=slug(title), name=title, items=items))
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../rooms/estimate9.js'), 'w') as f:
    f.write('// Version 9 materials list. Made by estimate/make_v9.py: change it there, not here.\nexport default ' + json.dumps(dict(key='v9', version='Version 9', date='December 2026', tax=.06, contingency=.10, low=.15, high=.25, sections=data), ensure_ascii=False, indent=1) + ';\n')

# ---- workbook ----------------------------------------------------------------------------------
wb = Workbook(); su = wb.active; su.title = 'Summary'; m = wb.create_sheet('Materials')
hd = PatternFill('solid', fgColor='E8EAED'); inp = PatternFill('solid', fgColor='FFF4CC')
B = Font(bold=True); wrap = Alignment(wrap_text=True, vertical='top'); topa = Alignment(vertical='top')
usd, usd2 = '"$"#,##0', '"$"#,##0.00'
head = ['Section', 'Item', 'Order qty', 'Unit', 'Unit price', 'Cost', 'Price from', 'Measured', 'Waste', 'What it covers', 'Brand and product']
m.append(head)
r = 2
for name, rows in S:
    for item, q, w, unit, price, basis, note in rows:
        m.append([name, item, f'=ROUNDUP(ROUND(H{r}*(1+I{r}),2),0)', unit, price, f'=C{r}*E{r}', basis, round(q, 1), w, note, ' '.join(BRANDS.get(item, ('', ''))[:2]).strip()]); r += 1
last = r - 1
for c in m[1]: c.fill = hd; c.font = B
for row in m.iter_rows(min_row=2, max_row=last):
    for c in row: c.alignment = topa
    row[1].alignment = wrap; row[9].alignment = wrap; row[0].alignment = wrap
    row[2].number_format = '#,##0'; row[4].number_format = usd2; row[5].number_format = usd
    row[7].number_format = '#,##0.0'; row[8].number_format = '0%'; row[4].fill = inp
for col, w in zip('ABCDEFGHIJK', [21, 38, 10, 8, 11, 11, 13, 11, 8, 62, 46]): m.column_dimensions[col].width = w
m.freeze_panes = 'C2'
t = Table(displayName='Materials', ref=f'A1:K{last}'); t.tableStyleInfo = TableStyleInfo(name='TableStyleLight1', showRowStripes=False); m.add_table(t)

su['A1'] = 'Version 9 material cost estimate'; su['A1'].font = Font(bold=True, size=14)
su['A2'] = '3088 Delps Road · December 2026 · materials only, no labor. Keeps the 8′ block walls with wood framing on top, the slab, the electric meter, the well and the septic system.'
n = len(S); T = 15; first = T + 1; end = T + n
rows = [(4, 'Materials', f'=B{end+1}', usd), (5, 'Sales tax', '=B4*B10', usd), (6, 'Contingency', '=(B4+B5)*B11', usd), (7, 'Estimated total', '=SUM(B4:B6)', usd),
        (8, 'Likely range, low', '=B7*(1-B12)', usd), (9, 'Likely range, high', '=B7*(1+B13)', usd),
        (10, 'Sales tax rate (Pennsylvania)', .06, '0%'), (11, 'Contingency rate', .10, '0%'), (12, 'Range below', .15, '0%'), (13, 'Range above', .25, '0%')]
for rr, a, b, f in rows:
    su.cell(rr, 1, a); c = su.cell(rr, 2, b); c.number_format = f
    if rr >= 10: c.fill = inp; su.cell(rr, 3, 'Change this and the totals follow')
for c in ('A7', 'B7'): su[c].font = Font(bold=True, size=12)
for i, h in enumerate(['Section', 'Cost', 'Share']): c = su.cell(T, i+1, h); c.fill = hd; c.font = B
for i, (name, _) in enumerate(S):
    q = first + i; su.cell(q, 1, name)
    su.cell(q, 2, f'=SUMIFS(Materials!$F$2:$F${last},Materials!$A$2:$A${last},A{q})').number_format = usd
    su.cell(q, 3, f'=B{q}/$B${end+1}').number_format = '0%'
su.cell(end+1, 1, 'Materials total').font = B; c = su.cell(end+1, 2, f'=SUM(B{first}:B{end})'); c.font = B; c.number_format = usd
for i in (1, 2, 3): su.cell(end+1, i).border = Border(top=Side(style='thin'))
su.column_dimensions['A'].width = 46; su.column_dimensions['B'].width = 14; su.column_dimensions['C'].width = 34

no = wb.create_sheet('Notes')
notes = [('Not in the total', None),
 ('Labor and equipment', 'All labor, machine rental, scaffolding, tools, dumpsters and taking down what is there now.'),
 ('Fees', 'Engineer, permits, inspections, survey, delivery charges (except fill and ready-mix) and builder markup.'),
 ('Utilities outside the house', 'The drains and water connect to the lines that are there now, and the well stays. The septic system stays too but needs changes; those are still to be worked out, so they are listed with no price.'),
 ('Landscaping and garage', 'Driveway, front walk, the stone steps down the bank on the north side (to be worked out later), topsoil and seed, planting, fences, fire pit and garage. The fill dirt against the house is in the list.'),
 ('Furniture', 'Beds, sofas, tables, TV, rugs, patio furniture and window blinds.'),
 ('What I assumed', None),
 ('Wood walls on the block', 'The 8′ block walls stay as they are, measured from the slab. Their tops end up 4′-11″ above the new first floor. 2×6 walls, 4′-2″ high, stand on them and carry the second floor, which keeps the 9′ ceilings. The windows and doors sit partly in the block and partly in the wood.'),
 ('The join', 'Wind pushes hardest on the wall near where the wood meets the block, and there is no floor at that height to brace it. An engineer has to design the rebar, grout, bolts and straps there. What is priced is a starting point.'),
 ('Inside finish', 'With half of each first-floor wall now wood, drywall over all of it is priced in place of painted block.'),
 ('Old openings', 'Old windows and doors are where the new ones go, but 37″ lower, so their bottoms are filled with block and their old lintels come out. Their heights were never measured.'),
 ('Footing', 'The old footing is sound, 16″ × 8″, and deep enough to carry the added block, floor and stone. If it is not, strengthening it is extra.'),
 ('Wiring', 'Not drawn for version 9, so it is priced from the floor area.'),
 ('Pricing', None),
 ('Online price', 'Set within prices or price ranges I found online in December 2026 (see Sources). Many were national guides, not local quotes.'),
 ('My estimate', 'My own budget figure for a typical mid-range product. No current price was found or looked up.'),
 ('Allowance', 'A round sum for something not designed or not chosen yet.'),
 ('Not priced yet', 'Known to be needed, but its details are still to come. It adds nothing to the total.'),
 ('Brands', 'Kolbe Forgent windows and doors and Velux skylights and the 6-ONE-18-GUARD gutter guards are the owner’s choice. Every other brand is a suggestion, and so are the window types and the Midnight color.'),
 ('Measured and Waste', 'Measured comes from the version 9 model. Waste is added for cuts and breakage, then the order is rounded up.')]
for i, (a, b) in enumerate(notes, 1):
    no.cell(i, 1, a).alignment = wrap
    if b is None: no.cell(i, 1).font = B; no.cell(i, 1).fill = hd; no.cell(i, 2).fill = hd
    else: no.cell(i, 2, b).alignment = wrap
no.column_dimensions['A'].width = 28; no.column_dimensions['B'].width = 90

so = wb.create_sheet('Sources')
src = [('Item', 'What it showed', 'Link'),
 ('Concrete block', '$2.50 each, national index, Q4 2026', 'https://www.gordian.com/?p=11644'),
 ('2×12 lumber', '20′ board $65.99, 16′ $42.99 (undated)', 'https://vcalc.com/wiki/2x12-Lumber-Pricing'),
 ('Treated 2×12×16', '$45 to $95 (undated)', 'https://dgfloors.com/2x12-pressure-treated-lumber-price/'),
 ('Subfloor, ¾″', '$40 to $70 a sheet, about $55', 'https://latestcost.com/advantech-3-4-inch-subfloor-price-per-sheet-installed-cost/'),
 ('Plywood, ⅝″', '$35.99 a sheet (California yard)', 'https://hillsflatlumber.com/p/cdx-plywood-cd58'),
 ('Standing-seam panels', '24 gauge painted, $3 to $4 a sq ft', 'https://www.westernstatesmetalroofing.com/blog/standing-seam-metal-roofing-cost-price'),
 ('Metal siding', 'Board and batten panels, $3 to $5 a sq ft', 'https://www.fixr.com/costs/metal-siding-installation'),
 ('Polyiso, 2″', '$18 to $48 a sheet', 'https://latestcost.com/2-inch-foam-sheet-price-cost-type-size-quantity/'),
 ('Stone veneer', '$4 to $11 a sq ft for flat pieces', 'https://homeguide.com/costs/stone-veneer-siding-cost'),
 ('Stone corners', '$17.49 a foot (Eldorado Stacked Stone)', 'https://www.thepricer.org/eldorado-stone-cost/'),
 ('Kolbe Forgent windows', '$900 to $1,500 a window installed (Twin Cities installer)', 'https://modernexteriorsystems.com/blog/kolbe-windows-review-contractor-honest-take'),
 ('Kolbe Forgent windows', '$950 to $1,500 a window installed (Idaho dealer)', 'https://woodwindowsinc.com/brands/kolbe/forgent/'),
 ('Kolbe Forgent line', 'Window and door types, colors', 'https://www.kolbewindows.com/Forgent'),
 ('Velux FCM 2246', '$278 to $669; laminated glass, $310', 'https://fergusonhome.com/velux-shop-all/c133051'),
 ('Mesh gutter guards, 6″', '$5.35 a foot, a similar product', 'https://www.leaf4go.com/products/6-easy-install-micromesh-gutter-protection-high-gloss-white'),
 ('6″ aluminum gutter', '$1.50 to $3 a foot, material only', 'https://dgfloors.com/6-inch-gutters-cost-per-foot/'),
 ('Fill dirt', '$10 to $30 a cu yd, Lehigh County estimate', 'https://hellogravel.com/locations/pennsylvania/macungie-18062/fill-dirt/'),
 ('White oak flooring', '$5 to $11 a sq ft', 'https://homegnome.com/blog/cost/hardwood-flooring-price/'),
 ('Maple cabinets', '$100 to $700 a foot, material only', 'https://latestcost.com/cost-maple-cabinets-prices-installation-budget-ranges/'),
 ('Quartz counters', '$50 to $150 a sq ft installed', 'https://fixr.com/costs/install-quartz-countertop'),
 ('Water heater', '180,000 BTU/h propane, $1,447 to $1,856', 'https://www.supplyhouse.com/Takagi-TK-340X3-PIH-180000-BTU-Ultra-Low-NOx-w-X3-Technology-Liquid-Propane-Indoor-Condensing-Tankless-Water-Heater-8-GPM'),
 ('Heat pump set', 'Outdoor unit with three ducted units, $8,391', 'https://acwholesalers.com/Mitsubishi-HVAC-MXZ-3C24NAHZ4-2-SEZ-KD09NA4-SEZ-KD12NA4/p156491.html')]
for x in src: so.append(x)
for c in so[1]: c.fill = hd; c.font = B
for row in so.iter_rows(min_row=2):
    for c in row: c.alignment = wrap
for col, w in zip('ABC', [24, 48, 80]): so.column_dimensions[col].width = w
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'v9-materials.xlsx'); wb.save(out)
print('rows', last-1, {k: round(v) for k, v in dict(infill=infill, over=over, studs1=studs1, wood_out=wood_out, wood_in=wood_in, stone=stone, foam_up=foam_up, foam_dn=foam_dn, roof=roof, porch=porch_roof, siding=siding, patio_face=patio_face, wall_ins=wall_ins, in_roof=in_roof, oak=oak, drywall=drywall, cmu_in=cmu_in, open1=open1, screens=screens, patio_ceil=patio_ceil).items()})
