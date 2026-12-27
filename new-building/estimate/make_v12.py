"""Version 12 materials, in two parts (make it weathertight; finish the house) -> v12-materials.xlsx and
rooms/estimate12.js.  Run: python3 estimate/make_v12.py
Quantities are worked out from rooms/building12.js (feet unless marked). Prices are the same December 2026
budget figures as make_v9.py, before sales tax, except where noted."""
import json, math, os, re, unicodedata
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

HERE = os.path.dirname(os.path.abspath(__file__))
# ---- geometry ----------------------------------------------------------------------------------
L, W = 40.0, 240.5/12; PER = 2*(L + W)
BLOCK, PLATE = 96, 241.25                    # top of the block; bottom of the roof at the wall face, in.
PITCH = 6
SL = math.hypot(12, PITCH)/12; UP = 9.5*PITCH/12   # slope length per foot; how far the ceiling rises to the ridge, ft
roof = 2*(120.25+36)/12*SL*43                # 3 ft eaves, 18 in. rakes
WIN1 = [32]*7 + [24]; SF = (193, 52)
open1 = (sum(WIN1)*48 + SF[0]*SF[1] + 3*36*84)/144
open2 = (30*30 + 2*48*66 + 2*36*54 + 30*30 + 2*48*72)/144
screens = (6*42.67*50 + 4*50*50 + 2*91*45.5/2)/144
patio_op = (36*30 + 36*84)/144
gable = W*(120.25*PITCH/12/12)/2
siding = PER*(PLATE-BLOCK)/12 + 2*gable - open2 - screens
patio_face = 19*9 + 19*UP/2 - patio_op + 45*40/12 + (6*42.67 + 4*50)*12/144   # with the band over the screens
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
 ('Temporary stair, rails and tarps', 1, 0, 'set', 350, A, 'The finished stair is in the second part'),
])
sec('Second-floor walls and roof framing', [
 ('Studs, 2×6×10', 118, .1, 'each', 11, E, 'Outside walls, the wall to the screened patio, patio posts and knee walls'),
 ('Studs, 2×6×14, gable walls', 38, .1, 'each', 16, E, ''),
 ('Plates, 2×6×16', 27, .08, 'each', 18, E, ''),
 ('Overhang ladders and bracing, 2×4×10', 28, .1, 'each', 7, E, 'No inside walls'),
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
 ('Cedar tongue-and-groove, roof overhangs', 345, .12, 'sq ft', 6.75, E, 'Closes in the eaves and gable ends'),
 ('Clear finish for the cedar', 1, 0, 'set', 150, E, ''),
 ('Patio deck: waterproof membrane and drains', 235, .15, 'sq ft', 4, E, '⚠ The screened patio\'s floor is a roof over the rooms below, so it has to be watertight too'),
])
sec('Vinyl siding', [
 ('Board and batten vinyl siding, vertical, grey', siding+patio_face, .12, 'sq ft', 2.75, E, f'{siding:,.0f} sq ft outside and {patio_face:,.0f} sq ft inside the patio. No price for the material alone was found; guides give about $4 to $10 a sq ft with labor. Darker colors cost more'),
 ('Vinyl corners, J-channel and starter strip', 640, .1, 'ft', 1.9, E, 'Round every upstairs window, door and screen, along the roof and at the corners'),
 ('Base flashing over the top of the block, aluminum', PER, .1, 'ft', 4, E, 'Where the siding laps over the block'),
 ('Siding nails and mounting blocks', 1, 0, 'set', 160, E, 'Blocks for the lights, outlets and vents'),
])
sec('Windows and outside doors', [
 ('Windows, 32″ × 48″', 7, 0, 'each', 950, E, 'N1, N2, S1, S3, S4, W1, W2. Installers quote $900 to $1,500 a window with labor; no price for the window alone is published. Get a dealer quote'),
 ('Window, 24″ × 48″', 1, 0, 'each', 850, E, 'S2'),
 ('Windows, 48″ × 72″', 2, 0, 'each', 1800, E, 'U6, U11: the upstairs bedroom, east side'),
 ('Windows, 48″ × 66″', 2, 0, 'each', 1700, E, 'U1, U2: the upstairs bedroom, north side. They have to open wide enough to climb out of'),
 ('Windows, 36″ × 54″', 2, 0, 'each', 1175, E, 'U4, U9'),
 ('Windows, 30″ × 30″', 2, 0, 'each', 700, E, 'U3, U5'),
 ('Window, 36″ × 30″', 1, 0, 'each', 750, E, 'U8, to the patio'),
 ('Kitchen window, four units, each 4′-0″ × 4′-4″', 4, 0, 'each', 1150, E, 'SF, joined on site. ⚠ Kolbe to confirm the joints'),
 ('Joining kit and reinforcing for the kitchen window', 1, 0, 'set', 600, A, ''),
 ('Glass doors, 3′ × 7′, fiberglass', 4, 0, 'each', 2900, E, 'D1, D3, D4 and U7'),
 ('Door handles, locks and hinges', 4, 0, 'set', 300, E, ''),
 ('Sill pans, outside trim and sills', 1, 0, 'set', 700, A, ''),
 ('Flashing tape and sealant', 1, 0, 'set', 520, E, ''),
])
# ---- part 2: finish the house ----------------------------------------------------------------------
SHELL = len(S)
PORCH = 38*94/12*math.hypot(12, 3)/12        # the porch's roof: 7′-10″ out from the wall, 3-in-12
in_roof = 2*(120.25/12*SL)*27.5; patio_ceil = 2*(120.25/12*SL)*12.5
band = PER*(120-BLOCK)/12                                        # the short wall and the edge of the second floor
wall_ins = (2*27.5 + 2*W)*(PLATE-121.5)/12 + 2*gable - open2 - patio_op + band
cmu_in = 2*(38.73+18.77)*8 - open1                               # foam on the inside of the block
walls_in = 11.5 + 12.4 + 6.9 + 26.4 + 12 + 6.6                   # inside walls, both floors
drywall = (floor_in-hole) + in_roof + (30.8*18 - 105 + 40) + (26.4*18 + 2*(19*9 + 19*UP/2) - open2 - patio_op) + (26.4*2*12.4 + 2*12*11.2 + 6.6*2*10.5 - 130) + 86 + 2*(38.73+18.77)*9 - open1
plank, oak, tile = 132 + 542 - 60, 252 + 132 - hole + 40, 54 + 59
sec('Under-slab plumbing', [
 ('Concrete mix to patch the slab, 80 lb', 10, .1, 'bag', 6.5, E, 'About 18 sq ft of small cuts, 4″ thick'),
 ('Gravel and bedding for the trenches', 3, .1, 'ton', 48, E, 'Mostly for the 33′ trench outside the south wall'),
 ('Rebar, #4, 20′, and epoxy for the patch', 3, .1, 'each', 20, E, 'Drilled and glued into both sides of the cuts'),
 ('Vapor barrier, 15 mil, and seam tape', 1, 0, 'set', 110, E, ''),
 ('Drain pipe, PVC, 3″ and 4″', 84, .15, 'ft', 4.2, E, 'To the existing sewer. ⚠ Its depth is assumed'),
 ('Drain and vent pipe, PVC, 1½″ and 2″', 96, .15, 'ft', 2.4, E, ''),
 ('Wall sleeves with seals, and core drill rental', 1, 0, 'set', 420, E, 'Three 5″ holes through the block below the slab'),
 ('Foam board over the outside drains, 2″', 3, .1, 'sheet', 48, E, '4×8 sheets of XPS cut 24″ wide'),
 ('Drain fittings, traps, cleanouts, vents', 1, 0, 'set', 1000, E, 'Includes the outside cleanout'),
 ('Radon pipe under the slab', 1, 0, 'set', 130, A, 'Not drawn. It is cheap while the slab is open'),
 ('Septic system changes', 1, 0, 'set', 0, 'Not priced yet', 'The details are still to be worked out, so nothing is in the total for it'),
])
sec('Water and propane', [
 ('Water pipe, PEX, with fittings', 480, .1, 'ft', 1.1, E, ''),
 ('Sleeves for the water pipe under the slab', 130, .1, 'ft', .7, E, ''),
 ('Hot and cold manifold, shutoffs, main valve', 1, 0, 'set', 650, E, ''),
 ('Pipe insulation', 1, 0, 'set', 180, E, ''),
 ('Tankless water heater, propane, condensing', 1, 0, 'each', 1700, C, '180,000 BTU/h. Listed at $1,702 online'),
 ('Water heater vent, drain and valve kit', 1, 0, 'set', 380, E, ''),
 ('Outside faucets, washer box', 1, 0, 'set', 170, E, ''),
 ('Propane pipe and fittings', 120, .1, 'ft', 9, E, ''),
 ('Propane tanks, 120 gal, with regulators and pad', 2, 0, 'each', 1000, E, 'Suppliers often lend or lease these, and one may be enough'),
])
sec('Heating and cooling', [
 ('Two-zone heat pump, 18,000 BTU/h, with two wall heads', 1, 0, 'set', 3450, C, 'Living and kitchen, and bedroom 1. A cold-climate set with two 9,000 heads is listed at $3,450; the plan shows 12,000 and 6,000'),
 ('Single-zone heat pump, 9,000 BTU/h, with one wall head', 1, 0, 'set', 1700, E, 'Upstairs bedroom, cold-climate type. Ordinary ones were listed at $860 to $1,300'),
 ('Refrigerant lines, covers and wiring', 3, 0, 'set', 270, E, 'One for each wall head'),
 ('Outdoor unit stands', 2, 0, 'each', 130, E, ''),
 ('Bath wall heaters, electric', 2, 0, 'each', 190, E, ''),
 ('Heated floor mats and controls, both baths', 2, 0, 'each', 390, E, ''),
 ('Backup propane stove, 20,000 BTU/h', 1, 0, 'each', 2400, E, ''),
 ('Stove vent kit', 1, 0, 'each', 380, E, ''),
])
sec('Electrical', [
 ('Main panel, 200 amp, and feed from the existing meter', 1, 0, 'set', 850, E, '⚠ Assumes the existing meter base is rated for 200 amps'),
 ('Breakers, with arc-fault and ground-fault', 23, 0, 'each', 52, E, ''),
 ('Cable and boxes', 1, 0, 'set', 2600, A, 'Wiring is not drawn: priced from the floor area'),
 ('Outlets, switches, dimmers and plates', 92, 0, 'each', 9, A, ''),
 ('LED ceiling lights, thin type', 44, 0, 'each', 27, A, ''),
 ('Porch and canopy LED lights, outside rated', 14, 0, 'each', 32, A, ''),
 ('Island pendants', 3, 0, 'each', 170, E, ''),
 ('Under-cabinet, stair tread and vanity lighting', 1, 0, 'set', 850, A, ''),
 ('Smoke and carbon monoxide alarms', 6, 0, 'each', 48, E, ''),
 ('Outside outlets, heat pump disconnects, grounding', 1, 0, 'set', 430, E, ''),
 ('Internet and doorbell wiring', 1, 0, 'set', 280, A, ''),
])
sec('Insulation', [
 ('Polyiso foam, 2″ foil-faced, 4×8, inside the block', cmu_in/32, .1, 'sheet', 44, C, f'{cmu_in:,.0f} sq ft of first-floor wall, about R-13'),
 ('Strips, 1×3, and long screws into the block', cmu_in/1.33, .1, 'ft', .95, E, f'At 16″, to hold the foam and the drywall. ¼″ × 4″ flat-head masonry screws every 16″: about {round(cmu_in/1.33*1.1/1.33, -1):.0f}'),
 ('Foil tape, canned foam and sealant', 1, 0, 'set', 380, E, 'Every seam and edge sealed, so room air cannot reach the cold block'),
 ('Roof batts, R-30 high density', in_roof, .08, 'sq ft', 1.5, E, 'Between the 2×12 rafters'),
 ('Vent baffles', 1, 0, 'set', 250, A, 'Keep the 1¾″ air gap over the batts'),
 ('Wall batts, R-21', wall_ins, .08, 'sq ft', 1.05, E, 'Second-floor outside walls, the short wall on the block and the edge of the floor'),
 ('Floor batts, R-38, under the patio', 235, .08, 'sq ft', 1.75, E, 'Over the rooms below'),
 ('Sound batts for bath walls and pipes', 300, .05, 'sq ft', .95, E, ''),
])
sec('Inside walls, drywall, doors and stair', [
 ('Studs and plates, 2×6×10, end of bath 1\'s wall', 5, 0, 'each', 11, E, 'Round bath 2\'s drain, with steel straps over the cut plates'),
 ('Studs, 2×4×10', walls_in*12/16 + 6*4 + 25, .1, 'each', 7, E, f'{walls_in:,.0f} ft of inside walls, with corners, doors and pipe chases'),
 ('Plates, 2×4×16', walls_in*3/16, .1, 'each', 11.5, E, ''),
 ('Drywall, 4×8', drywall/32, .12, 'sheet', 17.5, E, f'{drywall:,.0f} sq ft. Moisture-resistant in the baths'),
 ('Joint compound, tape, corner bead, screws', drywall, 0, 'sq ft', .16, E, ''),
 ('Primer and paint', drywall, .05, 'sq ft', .22, E, 'One coat primer, two coats paint'),
 ('Swing doors with frames, solid flat slab', 3, 0, 'each', 340, E, 'Bedroom 1, bath 2 and laundry'),
 ('Pocket doors with frame kits', 3, 0, 'each', 480, E, 'Bath 1 (two) and the upstairs bedroom'),
 ('Levers and pulls', 6, 0, 'each', 60, E, ''),
 ('Window returns and trim', 1, 0, 'set', 650, E, 'The design has no baseboard'),
 ('Stair: steel stringers and oak treads', 1, 0, 'each', 6000, A, '16 risers, open risers with safety bars. Made to order. A plain wood stair would cost much less'),
 ('Stair handrail and bottom rail, wood', 44, .1, 'ft', 6.5, E, 'On the stair and round the stairwell'),
 ('Newel posts, painted wood', 4, 0, 'each', 45, E, ''),
 ('Balusters, ¾″ round black aluminum, pack of 10', 7, 0, 'pack', 48.49, C, '40″ long, cut to fit. $48.49 a pack at one store'),
 ('Railing brackets, bolts and finish', 1, 0, 'set', 120, E, ''),
])
sec('Flooring and tile', [
 ('Waterproof plank floor, oak look', plank, .1, 'sq ft', 4.5, E, 'First floor except bath 1, over the slab'),
 ('Underlayment with vapor barrier', plank, .1, 'sq ft', .6, E, ''),
 ('Leveling compound and slab prep', 1, 0, 'set', 380, A, '⚠ Test the slab for damp first'),
 ('White oak flooring, 7″ wide', oak, .1, 'sq ft', 8.5, C, 'Second floor except bath 2'),
 ('Flooring paper, nails and adhesive', oak, .05, 'sq ft', .55, E, ''),
 ('Floor tile, both baths', tile, .12, 'sq ft', 7, E, ''),
 ('Shower wall tile', 136, .15, 'sq ft', 8, E, ''),
 ('Tile backer, waterproofing, mortar, grout', tile+136, .1, 'sq ft', 4.5, E, ''),
])
sec('Kitchen', [
 ('Base cabinets, natural maple', 32, 0, 'ft', 360, C, 'Three sides and the island. Mid-range semi-custom'),
 ('Upper cabinets, natural maple', 7.2, 0, 'ft', 260, C, 'North wall only'),
 ('Refrigerator panels, fillers and handles', 1, 0, 'set', 850, E, ''),
 ('Quartz counters, cut and finished', 106, 0, 'sq ft', 78, C, 'Counters, island top and its two waterfall ends'),
 ('Backsplash tile', 25, .15, 'sq ft', 10, E, ''),
 ('Sink, faucet and disposal', 1, 0, 'set', 850, E, ''),
])
sec('Appliances', [
 ('Refrigerator, 36″', 1, 0, 'each', 2600, E, ''), ('Induction cooktop, 36″', 1, 0, 'each', 1800, E, ''), ('Downdraft vent', 1, 0, 'each', 1400, E, ''),
 ('Wall oven or under-counter oven', 1, 0, 'each', 1700, A, 'The plan shows a cooktop but no oven, so I added one'),
 ('Dishwasher', 1, 0, 'each', 900, E, ''), ('Washer and dryer', 1, 0, 'set', 2000, E, ''),
])
sec('Bathrooms and closets', [
 ('Corner shower base and glass, bath 1', 1, 0, 'each', 1300, E, ''), ('Shower base and glass, bath 2, 5′ × 3′', 1, 0, 'each', 1600, E, ''),
 ('Shower valves and trim', 2, 0, 'each', 420, E, ''), ('Toilets', 2, 0, 'each', 360, E, ''), ('Vanities with tops, 40″ and 36″', 2, 0, 'each', 900, E, ''),
 ('Vanity faucets and drains', 2, 0, 'each', 210, E, ''), ('Mirrors, towel bars and accessories', 2, 0, 'set', 320, E, ''), ('Bath fans with ducts and wall caps', 2, 0, 'each', 230, E, 'One should be a quiet type that can run all the time'),
 ('Built-in closets', (78+100+60)/12, 0, 'ft', 280, E, 'Bedroom 1 closet and the two wardrobes in the upstairs bedroom'),
 ('Laundry counter and shelf', 1, 0, 'each', 320, E, ''),
])
sec('Front porch, patio and gutters', [
 ('Cedar posts, 8×8×10', 4, 0, 'each', 290, E, ''),
 ('Porch beam, glulam', 38, .05, 'ft', 22, E, '⚠ Engineer to size'),
 ('Porch rafters and ledger, 2×8×10', 36, .06, 'each', 14, E, 'They reach 2′ past the posts'),
 ('Porch footings: forms, concrete, post bases', 4, 0, 'each', 150, E, 'Below frost'),
 ('Porch roof sheathing, ⅝″ plywood, 4×8', PORCH/32, .1, 'sheet', 38, C, ''),
 ('Porch roof: standing-seam panels, black', PORCH, .1, 'sq ft', 4.25, C, ''),
 ('Porch roof: ice and water barrier', PORCH, .1, 'sq ft', .75, E, ''),
 ('Porch roof: edge and wall trim', 70, .1, 'ft', 7.5, E, ''),
 ('Pine tongue-and-groove, porch and patio ceilings', 298+patio_ceil, .12, 'sq ft', 4, E, '1×6 boards'),
 ('Clear finish for the pine', 1, 0, 'set', 280, E, ''),
 ('North door canopy, steel with cedar slats', 1, 0, 'each', 2300, A, '7′ × 3′-6″. Made to order'),
 ('Stone pavers, porch and north stoop', 243, .1, 'sq ft', 9.5, E, ''),
 ('Crushed stone base and edging', 8, .1, 'ton', 48, E, ''),
 ('Patio pavers, porcelain, on pedestals', 228, .1, 'sq ft', 9, E, ''),
 ('Patio screens in aluminum frames', screens, .05, 'sq ft', 15, E, '10 panels and the 2 triangles in the gable'),
 ('Gutters, 6″ K-style seamless aluminum, black', 2*43, .05, 'ft', 4.5, E, 'Main roof only, both falling to the east end'),
 ('Gutter guards, 6″', 2*43, .05, 'ft', 9, E, '⚠ No price is published. Similar 6″ mesh guards sell for about $3 to $5.50 a foot'),
 ('Downspouts, 3″ × 4″ aluminum, black', 2*23, .1, 'ft', 5, E, ''),
 ('Gutter hangers, end caps, elbows, straps and sealant', 1, 0, 'set', 290, E, ''),
 ('Buried pipe for the downspouts, 4″, and stone pads', 27, .1, 'ft', 6, E, ''),
 ('Snow guards', 1, 0, 'set', 500, A, 'Over the porch and the north door'),
])
PARTS = [('shell', 'Make it weathertight', S[:SHELL]), ('finish', 'Finish the house', S[SHELL:])]
KW, MID = 'Forgent Series', ', Midnight outside'
BRANDS = {
 'Windows, 32″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'N1 N2 S1 S3 S4 W1 W2'), 'Window, 24″ × 48″': ('Kolbe', KW+' double hung'+MID, 'you', 'S2'),
 'Windows, 48″ × 72″': ('Kolbe', KW+' casement pair'+MID, 'you', 'U6 U11'), 'Windows, 48″ × 66″': ('Kolbe', KW+' casement pair'+MID, 'you', 'U1 U2'), 'Windows, 36″ × 54″': ('Kolbe', KW+' double hung'+MID, 'you', 'U4 U9'),
 'Windows, 30″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U3 U5'), 'Window, 36″ × 30″': ('Kolbe', KW+' awning'+MID, 'you', 'U8'),
 'Kitchen window, four units, each 4′-0″ × 4′-4″': ('Kolbe', KW+' direct set'+MID, 'you', 'SF'), 'Joining kit and reinforcing for the kitchen window': ('Kolbe', KW, 'you', ''),
 'Glass doors, 3′ × 7′, fiberglass': ('Kolbe', KW+' swinging patio door'+MID, 'you', 'D1 D3 D4 U7'), 'Door handles, locks and hinges': ('Kolbe', 'hardware to match the Forgent doors', 'you', ''),
 'Skylights, 2′ × 4′, curb-mounted': ('Velux', 'FCM 2246, fixed curb mount', 'you', 'Skylight_1 Skylight_2'),
 'Gutters, 6″ K-style seamless aluminum, black': ('', '', '', 'Gutter_(north) Gutter_(south)'), 'Downspouts, 3″ × 4″ aluminum, black': ('', '', '', 'Downspout_(north-east) Downspout_(south-east)'),
 'Gutter guards, 6″': ('The Brothers That Just Do Gutters', '6-ONE-18-GUARD', 'you', 'Gutter_guard_(north) Gutter_guard_(south)'),
 'Tankless water heater, propane, condensing': ('Rinnai', 'RU180i', 'me', 'Water_heater'), 'Two-zone heat pump, 18,000 BTU/h, with two wall heads': ('ACiQ', 'Extreme two-zone, cold-climate', 'me', 'Outdoor_unit_A'),
 'Balusters, ¾″ round black aluminum, pack of 10': ('Deckorators', 'Classic round, 40″', 'me', 'Stair_guard_(north) Stair_guard_(west)'),
 'Subfloor, ¾″ tongue-and-groove, 4×8': ('Huber', 'AdvanTech', 'me', ''), 'Joist hangers, 2×12': ('Simpson Strong-Tie', 'LUS210', 'me', ''), 'Rafter hangers, ties and straps': ('Simpson Strong-Tie', '', 'me', ''),
}
names = [x[0] for _, rows in S for x in rows]; assert all(k in names for k in BRANDS) and len(set(names)) == len(names)
order = lambda q, w: math.ceil(round(round(q, 1)*(1+w), 2))
TAX, CONT, LOW, HIGH = .06, .10, .15, .25
full = lambda m: m*(1+TAX)*(1+CONT)
cost = {n: sum(order(x[1], x[2])*x[4] for x in rows) for n, rows in S}
total = full(sum(cost.values()))

# ---- the viewer's list ---------------------------------------------------------------------------
slug = lambda t: re.sub('[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t).lower().replace('⅝', '5-8').replace('¾', '3-4').replace('½', '1-2')).strip('-')[:60]
data = []
for part, name, rows in [(k, n, rows) for k, _, secs in PARTS for n, rows in secs]:
    items = []
    for item, q, w, unit, price, basis, note in rows:
        b = BRANDS.get(item, ('', '', '', ''))
        items.append(dict(id=f'{slug(name)[:14].strip("-")}-{slug(item)}', name=item, brand=b[0], product=b[1], by=b[2], marks=[m.replace('_', ' ') for m in b[3].split()], qty=order(q, w), unit=unit, price=price, basis=basis, measured=round(q, 1), waste=w, note=note))
    data.append(dict(id=slug(name), name=name, part=part, items=items))
ids = [i['id'] for s in data for i in s['items']]; assert len(set(ids)) == len(ids)
scope = 'Materials only, no labor, machine rental or dumpsters. The block walls, slab, electric meter, well and septic system are there now. The driveway, landscaping, furniture and taking down what is there now are not included.'
with open(os.path.join(HERE, '../rooms/estimate12.js'), 'w') as f:
    f.write('// Version 12 materials list, in two parts. Made by estimate/make_v12.py: change it there, not here.\nexport default ' + json.dumps(dict(key='v12-shell', version='Version 12', parts=[dict(id=k, name=n) for k, n, _ in PARTS], scope=scope, file='version-12-materials.csv', date='December 2026', tax=TAX, contingency=CONT, low=LOW, high=HIGH, sections=data), ensure_ascii=False, indent=1) + ';\n')

# ---- workbook ------------------------------------------------------------------------------------
wb = Workbook(); su = wb.active; su.title = 'Summary'; m = wb.create_sheet('Materials'); no = wb.create_sheet('Notes')
hd, inp = PatternFill('solid', fgColor='E8EAED'), PatternFill('solid', fgColor='FFF4CC')
B, wrap, usd = Font(bold=True), Alignment(wrap_text=True, vertical='top'), '"$"#,##0'
m.append(['Part', 'Section', 'Item', 'Order qty', 'Unit', 'Unit price', 'Cost', 'Price from', 'Measured', 'Waste', 'What it covers', 'Brand and product'])
n = 2
for pname, name, rows in [(p, n_, rw) for _, p, secs in PARTS for n_, rw in secs]:
    for item, q, w, unit, price, basis, note in rows:
        m.append([pname, name, item, f'=ROUNDUP(ROUND(I{n}*(1+J{n}),2),0)', unit, price, f'=D{n}*F{n}', basis, round(q, 1), w, note, ' '.join(BRANDS.get(item, ('', ''))[:2]).strip()]); n += 1
last = n-1
for row in m.iter_rows(min_row=1, max_row=last):
    for c in row: c.alignment = wrap
    if row[0].row == 1:
        for c in row: c.fill = hd; c.font = B
        continue
    row[5].fill = inp; row[5].number_format = '"$"#,##0.00'; row[6].number_format = usd; row[8].number_format = '#,##0.0'; row[9].number_format = '0%'
for col, w in zip('ABCDEFGHIJKL', [20, 24, 40, 10, 8, 11, 11, 13, 11, 8, 60, 44]): m.column_dimensions[col].width = w
m.freeze_panes = 'D2'; m.auto_filter.ref = f'A1:L{last}'
su['A1'] = 'Version 12 material cost estimate'; su['A1'].font = Font(bold=True, size=14)
su['A2'] = 'December 2026 · materials only, no labor. Keeps the existing block walls, slab, meter, well and septic system.'
def put(r, a, b=None, f=usd, bold=False):
    su.cell(r, 1, a).font = Font(bold=bold); c = su.cell(r, 2, b); c.font = Font(bold=bold); c.number_format = f
# each part itemized by section, with its own tax, contingency and total
R, tops = 17, []
for _, pname, secs in PARTS:
    for c, t in enumerate([pname, 'Cost', 'Share of this part'], 1): x = su.cell(R, c, t); x.fill = hd; x.font = B
    a, z = R+1, R+len(secs)
    for i, (name, _) in enumerate(secs):
        put(a+i, name, f'=SUMIFS(Materials!$G$2:$G${last},Materials!$B$2:$B${last},A{a+i})'); su.cell(a+i, 3, f'=B{a+i}/$B${z+1}').number_format = '0%'
    put(z+1, 'Materials', f'=SUM(B{a}:B{z})', bold=True); put(z+2, 'Sales tax', f'=B{z+1}*$B$11'); put(z+3, 'Contingency', f'=(B{z+1}+B{z+2})*$B$12')
    put(z+4, f'Total: {pname[0].lower()}{pname[1:]}', f'=SUM(B{z+1}:B{z+3})', bold=True); tops.append(z+4); R = z+6
put(4, PARTS[0][1], f'=B{tops[0]}'); put(5, PARTS[1][1], f'=B{tops[1]}'); put(6, 'Whole house', '=B4+B5', bold=True)
put(7, 'Likely range, low', '=B6*(1-B13)'); put(8, 'Likely range, high', '=B6*(1+B14)')
for r, a, v in [(11, 'Sales tax rate (Pennsylvania)', TAX), (12, 'Contingency rate', CONT), (13, 'Range below', LOW), (14, 'Range above', HIGH)]:
    put(r, a, v, '0%'); su.cell(r, 2).fill = inp; su.cell(r, 3, 'Change this and the totals follow')
su.column_dimensions['A'].width = 52; su.column_dimensions['B'].width = 14; su.column_dimensions['C'].width = 34
for i, (a, b) in enumerate([
 ('Weathertight means', 'Roof on, walls closed in and sided, windows, skylights and outside doors in, and the bare block sealed. Inside it is still bare framing and block. The front porch, patio screens and gutters are in the second part.'),
 ('Not in the total', 'Labor, machine rental (slab saw, jackhammer, lift), scaffolding, dumpsters, taking down the old roof and windows, engineer, permits and delivery. Changes to the septic system, which are listed with no price. The driveway, landscaping and furniture.'),
 ('Assumed', 'The block and footing are sound. The existing window and door openings and their lintels are where the new ones go, except the kitchen window, which needs a new steel lintel. The openings were never measured on site.'),
 ('House wrap', 'If the siding waits, the wrap covers the walls in the meantime. Most brands allow about four months of sun; check the one you buy.'),
 ('Online price', 'Set within prices or ranges found online in December 2026, many of them national guides. The sources are in the version 9 estimate, except the mini-splits (hvacdirect.com, sylvane.com) and balusters (homedepot.com).'),
 ('My estimate', 'A budget figure for a typical mid-range product. No current price was found or looked up.'),
 ('Allowance', 'A round sum for something not designed or chosen yet.')], 1):
    no.cell(i, 1, a).font = B; no.cell(i, 1).alignment = wrap; no.cell(i, 2, b).alignment = wrap
no.column_dimensions['A'].width = 24; no.column_dimensions['B'].width = 95
wb.save(os.path.join(HERE, 'v12-materials.xlsx'))
for k, n, secs in PARTS: print(n, round(full(sum(cost[x] for x, _ in secs))), {x: round(cost[x]) for x, _ in secs})
print('whole', round(total), round(total*(1-LOW)), round(total*(1+HIGH)), dict(drywall=round(drywall), cmu_in=round(cmu_in), wall_ins=round(wall_ins), oak=round(oak)))
