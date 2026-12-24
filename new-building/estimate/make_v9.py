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
new_h = (TOP - SLAB - OLD)/12               # 5.08 ft of new block on top of 8 ft
over = (sum(WIN1)*29 + SF[0]*29 + 3*36*25)/144      # new openings above the old wall top
infill = (sum(WIN1)*37 + SF[0]*37 + 3*36*37)/144    # bottoms of the old openings, 37 in. each
block_sf = PER_CL*new_h - over + infill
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
drywall = dw_ceil + dw_wall
cmu_in = 2*(38.73+18.77)*9 - open1
dig_h = (77-12.75)/12

C, E, A = 'Online price', 'My estimate', 'Allowance'
S = []  # (section, [(item, measured, waste, unit, price, basis, note)])
def sec(name, rows): S.append((name, rows))

sec('1. Block walls', [
 ('Concrete block, 8×8×16, standard', block_sf*1.125 - 183, .08, 'each', 2.75, C, f'{block_sf:.0f} sq ft: {new_h*12:.0f}″ of new wall on top of the 8′ walls, plus filling the bottom 37″ of the old window and door openings. 183 of the blocks are bond beam units (next line)'),
 ('Bond beam block, 8×8×16', 183, .05, 'each', 3.75, E, 'Two courses all round: under the second floor and at the join to the old wall'),
 ('Mortar, type S, 80 lb', block_sf*1.125/12.5, .1, 'bag', 13, E, 'About 12 blocks a bag'),
 ('Grout for cells and bond beams', 7.3, .1, 'cu yd', 195, E, 'Ready-mix. Upright cells about every 4′ and beside openings, full height, plus the bond beams'),
 ('Rebar, #5, 20′', 800/20, .08, 'each', 15, E, 'Upright bars in the new wall, two bars in each bond beam'),
 ('Epoxy and dowels, new block to old', 52, 0, 'each', 9, E, '⚠ Engineer to design the join'),
 ('Lintels over windows, doors and crawl space door', 58, .05, 'ft', 24, E, 'Precast or steel angle, 8″ bearing each end'),
 ('Steel lintel over the 16′ kitchen window', 1, 0, 'each', 1500, A, '⚠ Engineer to size: it carries wall and roof over a 16′ opening'),
 ('Block filler and paint, inside face', cmu_in, .05, 'sq ft', .55, E, 'The design shows painted block inside the first floor. Drywall there instead would add about $1,900'),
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
 ('Subfloor, ¾″ tongue-and-groove, 4×8', floor_in/32, .1, 'sheet', 55, C, f'{floor_in:.0f} sq ft'),
 ('Vapor barrier, 10 mil, with seam tape', 800, .1, 'sq ft', .22, E, 'Over the old slab, turned up the walls'),
 ('Slab crack repair and sealer', 1, 0, 'set', 250, A, ''),
 ('Crawl space door, insulated, 3′-0″ × 2′-4″', 1, 0, 'each', 650, E, ''),
 ('Floor hatch, insulated', 1, 0, 'each', 250, E, 'Under the stair'),
])
sec('3. Second floor framing', [
 ('Joists, 2×12×20, Douglas fir No. 1', 50, .04, 'each', 74, C, 'At 12″. Includes the four-ply trimmers and three-ply headers at the stair. No. 1 grade is often a special order'),
 ('Ledgers, pressure-treated 2×12×16', 5, .1, 'each', 62, C, 'North and south walls'),
 ('Ledger anchors, ⅝″', 60, .05, 'each', 9, E, '⚠ Engineer to space them'),
 ('Joist hangers, 2×12', 84, .03, 'each', 4.5, E, ''),
 ('Heavy hangers at the stair opening', 8, 0, 'each', 45, E, ''),
 ('Subfloor, ¾″ tongue-and-groove, 4×8', (floor_in-hole)/32, .1, 'sheet', 55, C, f'{floor_in-hole:.0f} sq ft, stair opening left out'),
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
 ('Wall sheathing, ½″ plywood, 4×8', siding/32, .12, 'sheet', 29, E, f'{siding:.0f} sq ft'),
 ('Roof sheathing, ⅝″ plywood, 4×8', (roof+porch_roof)/32, .1, 'sheet', 38, C, f'Main roof {roof:.0f} sq ft and porch roof {porch_roof:.0f} sq ft'),
 ('Rafter hangers, ties and straps', 1, 0, 'set', 1400, E, '62 ridge hangers, 62 hurricane ties, overhang and post hardware'),
 ('Nails, screws and structural screws', 1, 0, 'set', 900, A, ''),
 ('House wrap and tape', siding, .15, 'sq ft', .28, E, 'Second-floor walls'),
])
sec('5. Roofing', [
 ('Standing-seam steel panels, 24 gauge, black', roof+porch_roof, .1, 'sq ft', 4.25, C, 'Painted finish, with clips and screws'),
 ('Ridge, edge, eave and wall trim', 263, .1, 'ft', 7.5, E, ''),
 ('Ice and water barrier', 2*43*6+porch_roof, .1, 'sq ft', .75, E, '6′ up from both eaves, and the whole porch roof'),
 ('Synthetic underlayment', roof-516, .1, 'sq ft', .16, E, ''),
 ('Ridge vent and eave vents', 129, .05, 'ft', 4.5, E, ''),
 ('Skylights, 2′ × 4′, curb-mounted', 2, 0, 'each', 400, C, 'Low-E laminated glass. Bedrooms 2 and 3'),
 ('Skylight curbs and metal flashing', 2, 0, 'set', 230, E, ''),
 ('Fascia, 2×8 with metal cover', 144, .1, 'ft', 7, E, ''),
 ('Gutters, guards and downspouts', 212, .05, 'ft', 9.5, E, 'Main eaves, porch and four downspouts'),
 ('Snow guards', 1, 0, 'set', 500, A, 'Over the porch and the north door'),
])
sec('6. Insulation', [
 ('Air and water coating on the block', foam_up+PER_OUT*.75, .1, 'sq ft', 1.0, E, ''),
 ('Polyiso foam, 1½″ foil-faced, 4×8 (outside walls)', 2*foam_up/32, .1, 'sheet', 36, E, f'Two layers on {foam_up:.0f} sq ft'),
 ('XPS foam, 1½″, 4×8 (near and below the ground)', 2*foam_dn/32, .1, 'sheet', 44, E, f'Two layers on {foam_dn:.0f} sq ft, down to the footing. ⚠ Depth of the footing not known'),
 ('Furring, pressure-treated 1×4', 1200, .1, 'ft', .85, E, 'Every 16″ and round each opening'),
 ('Long screws through the foam into the block', 900, .1, 'each', 1.15, E, '⚠ Engineer to confirm size and spacing'),
 ('Foam tape, canned foam, insect screen, termite strip cover', 1, 0, 'set', 950, E, ''),
 ('Roof batts, R-30 high density', in_roof, .08, 'sq ft', 1.5, E, 'Between the rafters over the heated rooms'),
 ('Polyiso foam, 1½″, 4×8 (under the rafters)', in_roof/32, .1, 'sheet', 36, E, ''),
 ('Polyiso foam, 2″, 4×8 (under the rafters)', in_roof/32, .1, 'sheet', 44, C, ''),
 ('Strapping, 1×3, and long screws', 500, .1, 'ft', .95, E, ''),
 ('Wall batts, R-21', wall_ins, .08, 'sq ft', 1.05, E, 'Second-floor outside walls'),
 ('Floor batts, R-38, under the patio', 235, .08, 'sq ft', 1.75, E, 'Over the heated rooms below'),
 ('Sound batts for bath walls and pipes', 300, .05, 'sq ft', .95, E, ''),
 ('Sealants and vent baffles', 1, 0, 'set', 450, A, ''),
])
sec('7. Stone, siding and soffits', [
 ('Thin stacked stone, flat pieces', stone-32, .1, 'sq ft', 9.5, C, f'{stone:.0f} sq ft of wall, from just above the ground to the top of the porch roof. The largest single choice in the estimate: $6 to $14 is common'),
 ('Thin stone, corner pieces', 43, .1, 'ft', 17.5, C, 'Four outside corners'),
 ('Cement board, ½″, 3×5', stone/15, .1, 'sheet', 17, E, ''),
 ('Polymer mortar for the stone, 50 lb', stone/25, .1, 'bag', 42, E, ''),
 ('Cement board screws and seam tape', 1, 0, 'set', 320, E, ''),
 ('Stone cap and sloped flashing on top', PER_FACE, .08, 'ft', 20, E, 'Where the stone meets the siding'),
 ('Metal siding, grey, hidden fasteners', siding+patio_face, .12, 'sq ft', 4.25, C, f'{siding:.0f} sq ft outside and {patio_face:.0f} sq ft inside the patio'),
 ('Siding corners and trim', 420, .1, 'ft', 5, E, ''),
 ('Cedar tongue-and-groove, soffits and ceilings', 259+228+patio_ceil, .12, 'sq ft', 6.75, E, 'Roof overhangs, porch ceiling and patio ceiling'),
 ('Clear finish for the cedar', 1, 0, 'set', 380, E, ''),
])
sec('8. Windows and outside doors', [
 ('Windows, 32″ × 48″, black fiberglass', 7, 0, 'each', 900, C, 'N1, N2, S1, S3, S4, W1, W2'),
 ('Window, 24″ × 48″', 1, 0, 'each', 780, C, 'S2'),
 ('Windows, 48″ × 72″', 4, 0, 'each', 1700, E, 'U1, U2, U6, U11: bedrooms 2 and 3. Large enough to need a dealer quote'),
 ('Windows, 36″ × 60″', 2, 0, 'each', 1150, C, 'U4, U9'),
 ('Windows, 30″ × 30″', 2, 0, 'each', 620, C, 'U3, U5'),
 ('Window, 36″ × 30″', 1, 0, 'each', 680, C, 'U8, to the patio'),
 ('Kitchen storefront window, 16′-1″ × 4′-4″', SF[0]*SF[1]/144, 0, 'sq ft', 75, E, 'Aluminum with a thermal break, insulated glass. Online installed prices run $40 to $150 a sq ft'),
 ('Glass entry doors, 3′ × 7′, fiberglass', 4, 0, 'each', 1500, C, 'D1, D3, D4 and the patio door'),
 ('Locksets, deadbolts and hinges', 4, 0, 'set', 300, E, ''),
 ('Patio screens in aluminum frames', screens, .05, 'sq ft', 15, E, '10 panels and the 2 triangles in the gable'),
 ('Deep window and door frames, sills', 210, .1, 'ft', 11, E, 'To reach across the foam and stone on the first floor'),
 ('Flashing tape and sealant', 1, 0, 'set', 520, E, ''),
])
sec('9. Porch, canopy, steps and grading', [
 ('Cedar posts, 8×8×10', 4, 0, 'each', 290, E, ''),
 ('Porch beam, glulam', 38, .05, 'ft', 22, E, '⚠ Engineer to size'),
 ('Porch rafters and ledger, 2×8×8', 36, .06, 'each', 11, E, ''),
 ('Porch footings: forms, concrete, post bases', 4, 0, 'each', 150, E, 'Below frost'),
 ('North door canopy, steel with cedar slats', 1, 0, 'each', 2300, A, '7′ × 3′. Made to order'),
 ('Fill dirt, delivered', 120, .2, 'cu yd', 28, C, '⚠ Assumes flat ground 4″ below the slab. Have the levels measured'),
 ('Topsoil and seed for the bank', 15, .1, 'cu yd', 45, E, ''),
 ('Stone pavers, porch and north stoop', 243, .1, 'sq ft', 9.5, E, ''),
 ('Crushed stone base and edging', 12, .1, 'ton', 48, E, ''),
 ('Stone step slabs, 4′ wide', 8, 0, 'each', 260, E, 'West and north steps'),
 ('Step handrails, black steel', 2, 0, 'each', 480, E, ''),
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
 ('Drywall, 4×8', drywall/32, .12, 'sheet', 17.5, E, f'{drywall:.0f} sq ft: ceilings, second-floor walls and inside walls. Moisture-resistant in the baths'),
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
 ('Drain and vent pipe, PVC, 1½″ and 2″', 74+23, .15, 'ft', 2.4, E, ''),
 ('Drain fittings, hangers, traps, cleanouts, vents', 1, 0, 'set', 900, E, ''),
 ('Water pipe, PEX, with fittings', 550, .1, 'ft', 1.1, E, ''),
 ('Hot and cold manifold, shutoffs, main valve', 1, 0, 'set', 650, E, ''),
 ('Pipe insulation', 1, 0, 'set', 180, E, ''),
 ('Tankless water heater, propane, condensing', 1, 0, 'each', 1700, C, '180,000 BTU/h'),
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

# ---- workbook ----------------------------------------------------------------------------------
wb = Workbook(); su = wb.active; su.title = 'Summary'; m = wb.create_sheet('Materials')
hd = PatternFill('solid', fgColor='E8EAED'); inp = PatternFill('solid', fgColor='FFF4CC')
B = Font(bold=True); wrap = Alignment(wrap_text=True, vertical='top'); topa = Alignment(vertical='top')
usd, usd2 = '"$"#,##0', '"$"#,##0.00'
head = ['Section', 'Item', 'Order qty', 'Unit', 'Unit price', 'Cost', 'Price from', 'Measured', 'Waste', 'What it covers']
m.append(head)
r = 2
for name, rows in S:
    for item, q, w, unit, price, basis, note in rows:
        m.append([name, item, f'=ROUNDUP(ROUND(H{r}*(1+I{r}),2),0)', unit, price, f'=C{r}*E{r}', basis, round(q, 1), w, note]); r += 1
last = r - 1
for c in m[1]: c.fill = hd; c.font = B
for row in m.iter_rows(min_row=2, max_row=last):
    for c in row: c.alignment = topa
    row[1].alignment = wrap; row[9].alignment = wrap; row[0].alignment = wrap
    row[2].number_format = '#,##0'; row[4].number_format = usd2; row[5].number_format = usd
    row[7].number_format = '#,##0.0'; row[8].number_format = '0%'; row[4].fill = inp
for col, w in zip('ABCDEFGHIJ', [21, 38, 10, 8, 11, 11, 13, 11, 8, 62]): m.column_dimensions[col].width = w
m.freeze_panes = 'C2'
t = Table(displayName='Materials', ref=f'A1:J{last}'); t.tableStyleInfo = TableStyleInfo(name='TableStyleLight1', showRowStripes=False); m.add_table(t)

su['A1'] = 'Version 9 material cost estimate'; su['A1'].font = Font(bold=True, size=14)
su['A2'] = '3088 Delps Road · December 2026 · materials only, no labor. Reuses the 8′ block walls, the slab and the electric meter.'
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
 ('Utilities outside the house', 'The drains and water connect to the lines that are there now. A new septic system, sewer line, well or electric service would be extra.'),
 ('Landscaping and garage', 'Driveway, front walk, planting, fences, fire pit and garage.'),
 ('Furniture', 'Beds, sofas, tables, TV, rugs, patio furniture and window blinds.'),
 ('What I assumed', None),
 ('Block walls', f'8′ is measured from the slab. The top of the block has to be 13′-1″ above the slab for the raised floor and 9′ ceilings, so about 5′-1″ of new block goes on top. The drawings had assumed 10′ walls and 37″ of new block.'),
 ('Old openings', 'Old windows and doors are where the new ones go, but 37″ lower, so their bottoms are filled with block and their old lintels come out. Their heights were never measured.'),
 ('Footing', 'The old footing is sound, 16″ × 8″, and deep enough to carry the added block, floor and stone. If it is not, strengthening it is extra.'),
 ('Wiring', 'Not drawn for version 9, so it is priced from the floor area.'),
 ('Pricing', None),
 ('Online price', 'Set within prices or price ranges I found online in December 2026 (see Sources). Many were national guides, not local quotes.'),
 ('My estimate', 'My own budget figure for a typical mid-range product. No current price was found or looked up.'),
 ('Allowance', 'A round sum for something not designed or not chosen yet.'),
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
 ('Fiberglass windows', 'Pella Impervia, $300 to $1,700 a window', 'https://homeguide.com/costs/pella-windows-cost'),
 ('Glass entry doors', '3′ × 6′-8″ $846 to $1,364; 3′ × 8′ $1,686', 'https://homedepot.com/p/MMI-DOOR-36-in-x-96-in-Classic-Right-Hand-Inswing-Full-Lite-Clear-Painted-Fiberglass-Smooth-Prehung-Front-Door-Z009422R/206843405'),
 ('Skylights', '2′ × 4′ curb-mounted, $278 to $669', 'https://build.com/velux-fcm-2246-0005/s1450197'),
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
print('rows', last-1, {k: round(v) for k, v in dict(block_sf=block_sf, stone=stone, foam_up=foam_up, foam_dn=foam_dn, roof=roof, porch=porch_roof, siding=siding, patio_face=patio_face, wall_ins=wall_ins, in_roof=in_roof, oak=oak, drywall=drywall, cmu_in=cmu_in, open1=open1, screens=screens, patio_ceil=patio_ceil).items()})
