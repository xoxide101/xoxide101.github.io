"""Line-art masters → ABDCraft pictures (one picture file per set, loaded after border_icons2.js).

Each set: an index CSV + svg/ folder of 600 × 600 drawings (black strokes, no fills, straight-line paths M/L/Z).
The script writes LAB_ICONS[key] = [label, group, svg 24 × 24] for the app:
  - sorted into "Line art: <group>":
      by family  - set 1: the group of the picture each drawing was drawn from (a fam → group map file)
      by name    - other sets: keyword rules on the name (NAME_RULES below; first match wins)
  - near-copies dropped (same drawing to within 20 px of 600), labels fixed, numbers restart per subject
  - lines simplified (points within 0.6 px of the 600 master's line dropped), then scaled to 24 × 24 with 2 decimals
  - licence texts found in the set (LICENSE*.txt) are kept with the pictures: copied to abdcraft/licenses/

Run:
  set 1:  python -I qa/lineart-import.py family <set folder> <map file: fam=Group;…>  abdcraft/border_icons_lineart.js  la
  set 2:  python -I qa/lineart-import.py name   <set folder> -                         abdcraft/border_icons_lineart2.js l2
"""
import csv, collections, glob, hashlib, os, re, shutil, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
K = 24 / 600
NUM = re.compile(r'-?\d+(?:\.\d+)?')
# set 1: rows whose name says a maker rather than what is drawn (checked by eye), and where they belong
FIX = {'Turned ware': ('Light bulb', 'Tech'), 'Orbs': ('Moon', 'Nature')}

# set 2 and later: groups by words in the name (whole words of the hyphenated name; first rule that matches wins).
# Existing group names are reused so the sets share groups.
NAME_RULES = [
    ('Holidays', 'christmas snowman sleigh menorah jewish-star pumpkin pumpkin-scary ghost coffin tombstone grave skull confetti party-popper cookie-man easter fireworks torii'),
    ('Shapes and signs', 'circuit logic arrow arrows chevron chevrons caret check checks x-mark plus minus equal divide hash at ampersand asterisk copyright copyleft trademark registered servicemark creative-commons no-copyright no-creative-commons no-derivatives free-rights premium-rights peace yin-yang om ankh infinity alert exclamation question help info ban forbid sos radioactive radiation biohazard gender venus-and-mars number numbers 123 abc alpha beta delta lambda omega tilde section pilcrow quote quotes braces brackets parentheses tallymark tallymarks tallymark-1 dots circle circles square squares triangle triangles hexagon hexagons octagon pentagon pentagram polygon rectangle rectangle-vertical oval oval-vertical blob shape shape-2 shape-3 decagram starburst spiral whirl loop curly-loop slash slashes backslash pennant flag shield zodiac x x-square x-octagon cross'),
    ('Weather and sky', 'cloud cloud-rain cloud-snow cloud-storm cloud-fog sun moon moon-2 stars star star-half sparkle sparkles rain snow snowflake storm wind rainbow comet meteor planet saturn jupiter mercury neptune pluto uranus galaxy eclipse universe space orbit orbits haze mist tornado ufo alien satellite telescope sunrise sunset thermometer temperature umbrella iceberg volcano flood north-star lunar-node astroid sun-moon sun-wind sun-high sun-low snowflake-sun uv-index windsock'),
    ('Animals', 'cat dog bird fish butterfly bug spider snail turtle horse pig rabbit rat deer dragon duck panda squirrel worm bat canary shrimp paw paw-print bone mickey'),
    ('Food and drink', 'apple avocado bacon baguette banana bean beef beer bottle-wine bowl bowl-chopsticks bowl-spoon bread broccoli burger cake cake-roll cake-slice candy chocolate chocolate-bar carrot cheese cherry citrus coffee cookie croissant cupcake donut dumpling egg egg-crack egg-cracked egg-fried eggs glass glass-champagne glass-cocktail glass-full glass-gin glass-water grape ham ice-cream ice-cream-bowl ice-cream-cone lemon lollipop mango meat melon milk milkshake pepper pizza popcorn popsicle salad salt sandwich sausage soup teapot wine cup cup-soda mug carambola drumstick fork-knife fork-knife-crossed ladle chef-hat cooking-pot cooker grill grill-fork grill-spatula whisk bubble-tea bubble-tea-2 dessert martini can can-soda tools-kitchen leafy-green groceries'),
    ('Sports and games', 'ball ball-american-football ball-baseball ball-basketball ball-bowling ball-football ball-tennis ball-volleyball basketball baseball football football-helmet tennis-ball volleyball bowling golf golf-ball hockey-stick rugby rugby-ball cricket curling karate boxing-glove ice-skate ice-skating roller-skating skateboard skateboarding ski-jumping snowboarding swimming kayak archery-arrow chess chess-bishop chess-king chess-knight chess-pawn chess-queen chess-rook dice dices cards play-card play-card-a play-card-j play-card-k play-card-q playing-card playing-cards playing-cards-fan poker-chip joker gamepad joystick pacman pokeball meeple go-game tic-tac tic-tac-toe trophy medal medal-2 podium olympics olympic-torch dumbbell barbell gymnastics yoga run run-sprint treadmill stretching stretching-2 hula-hoop jump-rope puzzle roulette sport-billiard shuttlecock ping-pong scoreboard goal sport-shoe disc-golf waterpolo scuba-diving cliff-jumping trekking hiking-stick exercise-ball fidget-spinner diabolo play-basketball play-football play-handball play-volleyball tournament acrobatic weight lego toy-brick horse-toy monkeybar soccer-field shirt-sport whistle'),
    ('Music and film', 'music music-star eighth-note sixteenth-notes clef clef-alto clef-bass clef-staff clef-treble guitar guitar-electric guitar-pick piano drum microphone mic headphones headset vinyl radio cassette-tape album playlist playlist-add turntable metronome keyboard-music film movie clapperboard cinema camcorder video theater masks-theater drama podcast boom-box player-play player-pause player-stop speakerphone volume stereo-glasses spotlight file-music waveform'),
    ('Car and travel', 'car car-4wd car-crane car-crash car-door car-garage car-suv car-off-road bus bus-front bus-stop train train-front train-high-speed tram-front plane plane-arrival plane-departure plane-inflight plane-landing plane-takeoff plane-tilt ship ship-cargo ship-wheel sailboat sailboat-2 ferry truck truck-delivery truck-electric van motorbike moped scooter scooter-electric helicopter helicopter-landing rocket submarine tractor ambulance firetruck caravan camper rv-truck trailer drawbar-trailer utility-trailer semi-trailer road road-sign traffic-lights traffic-cone parking parking-meter gas-station fuel ev-charger charging-pile steering-wheel wheel anchor zeppelin air-balloon hot-air-balloon jetski speedboat segway unicycle drone forklift bulldozer backhoe crane tank cable-car aerial-lift luggage baggage-claim map map-pinned map-pins map-route route route-square compass signpost signpost-big direction direction-sign directions bike person-cycling tickets-plane life-buoy lifebuoy jetpack engine'),
    ('Buildings and places', 'building building-2 building-airport building-arch building-bank building-bridge building-broadcast-tower building-burj-al-arab building-carousel building-castle building-church building-circus building-community building-cottage building-eiffel-tower building-estate building-factory building-fortress building-garage building-hospital building-lighthouse building-monument building-mosque building-pavilion building-skyscraper building-stadium building-store building-tunnel building-warehouse building-wind-turbine buildings home home-2 home-eco castle church mosque tower tower-control bridge lighthouse school school-2 hospital hotel factory tent tent-tree landmark fountain park prison library dam stairs elevator escalator ferris-wheel carousel-vertical roller-coaster rollercoaster balcony smart-home doghouse birdhouse windmill campfire picnic-table cliff mountain mountain-snow pyramid world world-map earth globe'),
    ('Home', 'bed bed-double bed-flat bed-single bath sofa armchair armchair-2 rocking-chair chair-director lamp lamp-2 lamp-desk lamp-floor fridge refrigerator washing-machine wash-machine ironing ironing-steam broom broom-sparkles mop mop-sparkles vacuum-cleaner robot-vacuum towel-rack toilet-paper shower-head faucet wardrobe hanger clothes-rack pillow blinds desk shelving-unit key lock candle bucket soap-dispenser-droplet toothbrush toothbrush-sparkles razor razor-electric perfume perfume-bottle plunger fan heater air-conditioning outlet plug bulb lightbulb trash recycle basket microwave blender door door-closed door-enter door-exit window wall brick-wall fence garden-cart lawn-mower plant-pot watering-can'),
    ('Clothes and style', 'shirt jacket shoe sock cap hat-glasses glasses sunglasses eyeglass tie handbag rings gem diamond diamonds crown moustache venetian-mask mask face-mask leather yarn needle needle-thread spool jewellery'),
    ('All about me', 'mood-angry mood-annoyed mood-annoyed-2 mood-boy mood-confused mood-crazy-happy mood-cry mood-empty mood-happy mood-kid mood-look-down mood-look-left mood-look-right mood-look-up mood-nerd mood-nervous mood-neutral mood-puzzled mood-sad mood-sad-2 mood-sad-dizzy mood-sad-squint mood-sick mood-silence mood-sing mood-smile mood-smile-beam mood-smile-dizzy mood-surprised mood-tongue mood-tongue-wink mood-tongue-wink-2 mood-unamused mood-up mood-wink mood-wink-2 mood-wrrr mood-x mood-xd face-expressionless face-grinning face-neutral face-slightly-frowning face-slightly-smiling angry man woman user users users-group person persons-holding-hands friends baby-bottle baby-carriage diaper hand-click hand-finger hand-grab hand-little-finger hand-middle-finger hand-move hand-ring-finger hand-rock hand-stop hand-three-fingers hand-two-fingers handshake heart-handshake eye eye-closed ear mouth brain lungs muscle-bicep footprints footsteps accessibility accessible wheelchair deaf blind pray walk person-walk-arrival person-walk-departure person-running person-mind-body empathize thumbs-up thumbs-down thumb-up thumb-down heart hearts heart-broken heart-crack heart-star heart-plus spy old fingerprint'),
    ('Health and science', 'medical-cross pill pills pill-bottle syringe vaccine vaccine-bottle stethoscope bandage first-aid-kit dental dental-broken dna virus germ microscope flask flask-conical flask-round beaker test-tube test-tube-2 test-tubes test-pipe atom atom-2 magnet magnetic prism prism-light lens lens-concave lens-convex math function sum infinity geometry cube cube-unfolded sphere sphere-2 cylinder cone cone-2 hexagonal-prism hexagonal-pyramid frustum torus icosahedron octahedron irregular-polyhedron rectangular-prism hemisphere axis-x axis-y angle ruler ruler-2 ruler-3 ruler-measure drafting-compass abacus calculator heartbeat heart-pulse heart-rate-monitor activity activity-heartbeat iv-bag crutches capsule capsule-horizontal nurse checkup-list prescription medicine-syrup thermometer-sun physiotherapist massage health-recognition bone-fracture emergency-bed body-scan pendulum gaussian-distribution triangular-distribution uniform-distribution radius-bottom-left radius-top-left meter-cube meter-square'),
    ('Tech', 'device-3d-camera device-3d-lens device-airpods device-airpods-case device-airtag device-analytics device-audio-tape device-camera-phone device-cctv device-computer-camera device-computer-camera-2 device-desktop device-floppy device-gamepad device-gamepad-2 device-gamepad-3 device-heart-monitor device-imac device-ipad device-ipad-horizontal device-landline-phone device-laptop device-mobile device-mobile-charging device-mobile-message device-mobile-rotated device-mobile-vibration device-nintendo device-projector device-remote device-screen device-sd-card device-sim device-speaker device-tablet device-tv device-tv-old device-unknown device-usb device-vision-pro device-vision-pro-wifi device-watch device-watch-stats device-workstation devices devices-pc computer phone phone-call smartphone tv tv-2 printer mouse keyboard camera battery wifi bluetooth usb cpu gpu microchip memory server database code git api bot robot robot-arm robot-face ai router signal antenna nfc qr-code qrcode barcode cctv webcam projector remote-control browser file files folder folders html json csv pdf png jpg svg gif zip txt toml sql sdk terminal prompt settings toggle-left power radar broadcast rss link download upload share cloud-computing cloud-network cloud-data-connection network topology-bus pc-case airpods-l airpods-r earbuds watch solar-panel solar-electricity wind-electricity cable access-point satellite-dish'),
    ('Office', 'book books notebook notes note pen pencil ballpen highlighter eraser paperclip clipboard clipboard-list calendar calendar-clock calendar-event calendar-time calendar-week clock alarm hourglass stopwatch briefcase briefcase-2 briefcase-business mail mail-opened inbox archive stamp rubber-stamp email-stamp scissors chalkboard chalkboard-teacher graduation-cap certificate id id-badge id-card invoice receipt report presentation chart graph news newspaper article bookmark bookmarks label tag tags pin writing signature typography text pencil-ruler lectern desk school-bell bell-school address-book vote'),
    ('Shop and money', 'cash cash-banknote cash-coin cash-register coin coins coin-yen money moneybag wallet wallet-2 wallet-cards credit-card credit-card-pay creditcard-numbers bank piggy-bank pig-money shopping-bag shopping-basket shopping-cart gift gift-card ticket tickets discount percentage tax currency vault treasure-chest tip-jar banknote store paper-bag vip'),
    ('Tools', 'hammer hammer-ball-peen hammer-drill wrench screwdriver drill axe pickaxe shovel shovel-pitchforks chisel anvil tool tool-case toolbox ladder paint paint-bucket paint-gun paint-roller paintbrush brush brush-paint spray spray-can trowel screw nut blade pocket-knife construction helmet hard-hat barrier-block gauge saw mound-shovel wrecking-ball palette color-picker matchstick lighter flashlight fire-extinguisher fire-hydrant'),
    ('Nature', 'tree tree-deciduous tree-palm tree-pine trees leaf leaf-2 leaf-maple flower flower-2 plant plant-2 seedling sprout shrub cactus clover clover-2 mushroom rose wheat grain twig wood wave waves-horizontal big-wave beach shell feather acorn stone droplet droplets flame fire water'),
    ('Awards', 'award badge badges military-award military-rank rosette ribbon laurel-wreath laurel-wreath-1 laurel-wreath-2 laurel-wreath-3 michelin-star certificate'),
    # second pass (seen in set 2's leftovers): objects the first rules missed, then the screen and app icons
    ('Home', 'amphora bleach bleach-chlorine bleach-no-chlorine mailbox tube-lotion'),
    ('Clothes and style', 'backpack flip-flops'),
    ('Holidays', 'balloon wand'),
    ('Tools', 'barrel bomb lasso gradienter sword swords trident'),
    ('Office', 'bible gavel megaphone scroll shredder growth trending-up language languages language-hiragana language-katakana vocabulary timezone time-duration-0 12-hours 24-hours scribble sketching'),
    ('Car and travel', 'binoculars propeller siren urgent wiper wiper-wash gps location location-broken location-edit current-location navigation lane s-turn-up u-turn-left sign-left track e-passport automatic-gearbox manual-gearbox waypoints'),
    ('Sports and games', 'blocks bow club clubs spade fishing-hook fishing-rod hole parachute pool target target-2 xbox-a vs origami'),
    ('Shop and money', 'box box-seam box-multiple carton cardboards packages package-export package-import trolley taiwan-dollar transaction-euro'),
    ('Health and science', 'cane scale scale-outline'),
    ('Buildings and places', 'concierge-bell land-plot warehouse-waves'),
    ('Weather and sky', 'bolt zap parasol flare steam'),
    ('Nature', 'cannabis fall ripple'),
    ('Shapes and signs', 'confucius congruent-to conjunction opposition'),
    ('All about me', 'disabled speech thinking-high thinking-low thinking-medium zzz poo smoking smoking-no cigarette'),
    ('Food and drink', 'hamburger slice vegan'),
    ('Tech', 'polaroid photo photo-alt photo-compare photo-sensor laser dialpad voice voicemail recharging mobiledata seo current-direct 360 360-view 3d-rotate message message-2 message-forward message-reply messages notification send social shareplay'),
    ('Screen and app icons', 'a-b ad ad-2 adjustments adjustments-alt affiliate alt analyze aperture apps artboard aspect-ratio assembly asset augmented-reality auth-2fa automation background backspace baseline binary blend-mode blockquote blur bmp bold border-radius bounce-left box-model box-model-2 brightness brightness-2 brightness-auto brightness-half businessplan cancel capture cast category ce cell checkbox checklist clear-all clear-formatting click codeblock column-insert-left column-remove columns command components connection container contract contrast contrast-2 copy credits crop crosshair cut dashboard decimal deselect details dimensions drag-drop dual-screen duplicate ease-in-out edit edit-bulk emphasis error-404 exchange explicit exposure favicon filter filters flip-vertical float-center float-left float-none focus focus-2 focus-auto focus-centered fold forms frame freeze-column freeze-row freeze-row-column funnel gizmo grid-pattern grip-vertical h-1 hdr heading hierarchy hierarchy-2 hierarchy-3 highlight history history-toggle http-get http-post icons image image-generation image-in-picture indent-decrease indent-increase inner-shadow-bottom inner-shadow-left inner-shadow-top italic join-bevel join-round join-straight kerning keyframe keyframe-align-center keyframe-align-vertical keyframes layers layers-intersect layers-subtract layers-union layout license line list live-photo live-view load-balancer loader loader-dense loader-quarter loader-slow login logout logs macro markdown marquee matrix maximize mcp menu menu-deep menu-order mesh microfrontends middleware milestone minimize multiplier-0-5x multiplier-1-5x multiplier-1x multiplier-2x noise-reduction notdef object-scan opacity option outbound overline page-break panorama-horizontal panorama-vertical password paywall perspective pick picture-in-picture picture-in-picture-on picture-in-picture-top pinned pipeline placeholder point pointer pointer-collaboration progress prong protocol queue-pop-in queue-pop-out reduce-motion reference-image refresh regex relation-many-to-many relation-one-to-many relation-one-to-one reload reorder repeat repeat-once replace reserved-line resize restore rewind-backward-5 rewind-forward-5 rotate row-remove sandbox scan scan-letter-a scan-letter-t scan-position scan-traces schema screenshot script search secret-phrases select select-all selector self-hosting separator serverless shadow sitemap skew-y slideshow sort-ascending spaces spacing-vertical stack stack-2 stack-3 status-change step-into step-out sticker strikethrough stroke-curved stroke-dynamic stroke-straight stroke-width subscript subtask subtitles superscript swipe switch tab-close table table-column table-row tabs template tex texture tilt-shift timeline timeline-event tir tooltip transfer transfer-in transfer-out transform transition-top tray-empty tray-filled typeface uhd underline unlink unplug variable vector vector-bezier versions view-360 viewfinder viewport-wide vignette wallpaper webhook workflow xd xxx zero-config zoom-in zsh'),
]
RULE = {}
for g, words in NAME_RULES:
    for w in words.split():
        RULE.setdefault(w, g)
LEAD = {}   # first word of a hyphenated name (building-…, device-…, mood-…) when the whole name has no rule
for g, words in NAME_RULES:
    for w in words.split():
        LEAD.setdefault(w.split('-')[0], g)

def group_by_name(name):
    n = name.lower()
    if n in RULE: return RULE[n]
    parts = n.split('-')
    for i in range(len(parts) - 1, 0, -1):   # longest leading part that has a rule: "ball-wave" → "ball"
        if '-'.join(parts[:i]) in RULE: return RULE['-'.join(parts[:i])]
    for p in parts:
        if p in RULE: return RULE[p]
    return LEAD.get(parts[0], 'Things')

def paths(svg):
    return re.findall(r'<path[^>]*\sd="([^"]+)"', svg)

def rdp(pts, eps):   # Ramer–Douglas–Peucker: drop points that lie within eps of the line through their neighbours
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        i, j = st.pop(); (ax, ay), (bx, by) = pts[i], pts[j]; dx, dy = bx - ax, by - ay; L = (dx * dx + dy * dy) ** 0.5 or 1e-9
        best, bi = -1, -1
        for k in range(i + 1, j):
            px, py = pts[k]; dd = abs(dy * (px - ax) - dx * (py - ay)) / L if (dx or dy) else ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
            if dd > best: best, bi = dd, k
        if best > eps: keep[bi] = True; st += [(i, bi), (bi, j)]
    return [q for q, k in zip(pts, keep) if k]

def simplify(d, eps=0.6):   # the paths are M … L … Z polylines only
    out = []
    for m in re.finditer(r'M([^MZ]*)(Z?)', d):
        nums = [float(v) for v in NUM.findall(m.group(1))]
        pts = rdp(list(zip(nums[0::2], nums[1::2])), eps)
        if not pts: continue
        out.append('M%s %s' % pts[0] + ('L' + ' '.join('%s %s' % q for q in pts[1:]) if len(pts) > 1 else '') + m.group(2))
    return ''.join(out)

def scale(d):
    return NUM.sub(lambda m: ('%.2f' % (float(m.group()) * K)).rstrip('0').rstrip('.') or '0', d)

def near(svg):   # the same drawing to within 20 px: used to drop repeats
    return hashlib.md5(re.sub(r'\d+\.\d+', lambda m: str(round(float(m.group()) / 20)), svg).encode()).hexdigest()

def nice(name):   # "ball-american-football" → "Ball american football"; "3d-rotate" → "3D rotate"
    s = name.replace('-', ' ').strip()
    s = re.sub(r'\b(\d+)d\b', r'\1D', s)
    return s[:1].upper() + s[1:]

def main(MODE, SET, MAP, OUT, PREFIX):
    index = glob.glob(os.path.join(SET, '*index*.csv'))[0]
    rows = list(csv.DictReader(open(index, encoding='utf-8')))
    FAMCAT = dict(x.split('=', 1) for x in open(MAP, encoding='utf-8').read().strip().split(';')) if MODE == 'family' else {}
    seen, kept, dropped = set(), [], []
    for r in rows:
        svg = open(os.path.join(SET, 'svg', r['file']), encoding='utf-8').read()
        h = near(svg)
        if h in seen: dropped.append(r['name']); continue
        seen.add(h)
        if MODE == 'family':
            base = re.sub(r'\s+\d+$', '', r['name']).strip(); grp = FAMCAT.get(r['family'], 'General')
            if base in FIX: base, grp = FIX[base]
        else:
            base, grp = nice(r['name']), group_by_name(r['name'])
        kept.append((base, grp, paths(svg), r.get('source', '')))

    count, out, groups = collections.Counter(), [], collections.Counter()
    total = collections.Counter(b for b, _, _, _ in kept)
    for base, grp, ps, src in kept:
        count[base] += 1; n = count[base]
        key = PREFIX + '-' + re.sub(r'[^a-z0-9]+', '-', base.lower()).strip('-') + ('-' + str(n) if MODE == 'family' or total[base] > 1 else '')
        d = ''.join(scale(simplify(p)) for p in ps)
        group = 'Line art: ' + grp; groups[group] += 1
        label = f'{base} (line art {n})' if MODE == 'family' or total[base] > 1 else f'{base} (line art)'
        out.append(f"  [{key!r}, {label!r}, {group!r}, {d!r}],")

    # licences that came with the set travel with the pictures
    lic = sorted(glob.glob(os.path.join(SET, 'LICENSE*')))
    os.makedirs(os.path.join(ROOT, 'abdcraft', 'licenses'), exist_ok=True)
    for f in lic: shutil.copy(f, os.path.join(ROOT, 'abdcraft', 'licenses', os.path.basename(f)))
    srcs = collections.Counter(s for _, _, _, s in kept if s)
    credit = ('// Sources: ' + ', '.join(f'{s} ({n})' for s, n in srcs.items()) + '; licences in abdcraft/licenses/ (' + ', '.join(os.path.basename(f) for f in lic) + ')\n') if srcs else ''
    head = f"""// Line-art masters ({os.path.basename(os.path.normpath(SET))}): {len(kept)} black-line drawings, sorted into "Line art: …" groups
// ({'by the picture each was drawn from' if MODE == 'family' else 'by the words in their names'}). Made by qa/lineart-import.py from 600 × 600 drawings (near-copies dropped).
{credit}// Same rules as border_icons.js: 24 × 24; LAB_ICONS[key] = [label, category, svg]; class "k" keeps the line black.
(function () {{
  const I = window.LAB_ICONS || (window.LAB_ICONS = {{}});
  const S = 'class="k" fill="none" stroke="#2b2118" stroke-width=".42" stroke-linecap="round" stroke-linejoin="round"';
  [
"""
    tail = """  ].forEach(([k, label, cat, d]) => { I[k] = [label, cat, `<path ${S} d="${d}"/>`]; });
})();
"""
    open(OUT, 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(out) + '\n' + tail)
    print(f'kept {len(kept)}, dropped {len(dropped)} near-copies {dropped[:12]}; {len(count)} subjects; licences {[os.path.basename(f) for f in lic]}; groups:')
    for g, n in groups.most_common(): print(f'  {g}: {n}')
    things = [b for b, g, _, _ in kept if g == 'Things']
    print(f'Things ({len(things)}):', ', '.join(things))
    print('wrote', os.path.abspath(OUT), os.path.getsize(OUT), 'bytes')

if __name__ == '__main__':
    main(*sys.argv[1:6])
