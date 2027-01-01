import { due, Tables, fixed } from './human_slices.js';
import { coloursOf } from './human_uneven.js';
import { nailsHere, nailUniforms, FOLD, PLATE } from './human_nails.js';
import { linesOf, reliefTable, reliefSteps, bakeRelief, relieveSteps, bakeNeck, neckSteps, oldSkinBytes, oldHandBytes, RELIEF, CREASE, NECK, OLD_SKIN, OLD_HAND } from './human_age.js';
const THREE = globalThis.THREE;

export const K = {
    MEL_MAX: 1.0, BLOOD_MAX: 0.20, CURV_MAX: 1.0, LOG_RANGE: 12.0,
    THICK_MAX: 50.0, TISSUE_MAX: 4.0, TISSUE_REF: 1.4,
    IOR: 1.4,
    LOBE0: 0.75, LOBE1: 1.30, LOBE_MIX: 0.85,

    DIFF_NORMAL: [0.10, 0.20, 0.33],
    TRANS_FWD: 1.2,
    TRANS_MAX_MM: 12.0,
    TRANS_PAST_MM: 0.8,
    TRANS_SHADOW: true,
    TRANS: true, MICRO: true, PREINT: true,
    F90_HONOUR: true,
    LIGHT_SKIN_SPECULAR: true,

    PENUMBRA: null,

    SHADOW_SCATTER: {
        RINGS: [[1.6, 5, 0.0], [3.6, 5, Math.PI / 5]],
        W: [[0.4845, 0.3070, 0.2084], [0.7058, 0.2864, 0.0078], [0.8356, 0.1644, 0.0]],
        CONCAVE_MM: 20.0,
        AO: [0.35, 0.70],
        COARSE: true,
    },
    TRANS_LOOKUP: true,
    TRANS_COARSE: true,
    PORE_CELL_MM: 1.55,
    LINE_CELL_MM: 0.55,
    PORE_DEPTH_MM: 0.06, LINE_DEPTH_MM: 0.035,
    MICRO_FADE: [0.03, 0.10],

    MICRO_VAR: 0.035,
    SAA_SIGMA2: 0.15915494, SAA_KAPPA: 0.18,

    TOKSVIG_DEAD: 0.0035,
    ANISOTROPY: 16,

    EYE_PARTS: false,

    SHELL_GAIN: 1.0,
    SHELL_POW: 1.0,
    SHELL_TINT: [0.30, 0.17, 0.14],
    SHELL_LASH: 0.32,
    SHELL_LASH_MM: 1.5,

    SHELL_LID: { UP: [0.60, 6.08], LOW: [0.10, 1.2] },

    NOSE_LIGHT: { FLANK: [0.75, 0.05, 0.66], SKIN: 0.28, U: [9.0, -12.0], LOW: 0.45, V: [4.0, 11.0], END: [-28.0, -21.0], BALL: [0.30, 1.4], MOUND: 0.13, TO: [-0.94, 0.0, 0.34], AT: [-21.0, -5.0, 17.0], OUT_MM: 8.0, REACH: 0.25, LIDS: [0.489, 0.307, 0.221] },
    BALL_LIGHT: { ASIDE: { FROM: [0.64, 0.34], RIM_MM: 0.5 }, LID: [0.55, 2.7], SKY: 0.35, KEY: 0.20, SIDE: 0.4, WRAP: 0.25, NOSE: [0.66, 1.12, 0.30], TEMPLE: [0.64, 1.06, 0.78], GREY: 0.55, YOUNG: [0.97, 1.0, 1.04], OLD: [0.90, 0.87, 0.79], CORNER: [0.92, 0.85, 0.82], DEEP: [0.44, 0.45, 0.51] },

    RING_CAVITY: 1.5,
    RING_CAVITY_INNER: 0.75,

    LID_FOLD: 1.0,
    LID_FOLD_PORES: true,

    EYE_LIGHT: { DISC: 0.045, BOX: [0.07, 0.09], SOFT: 0.10, TISSUE: 0.2, PIX: 0.75,

        WINDOW: { SIZE: 0.58, SOFT: 0.05, FILTER: 0.6, EVEN: 0.8, SECOND: [0.36, 0.8] } },

    EYE_CORNER: { AT: [-12.1, -1.4], NASAL: [-11.2, -10.2], REACH: [7.0, 9.5], ROUGH: 0.55, AROUND: 0.61, PACK: [0.0, 0.03], AO: 0.45, OPEN: [0.58, 0.67],

        POCKET: { DEPTH_MM: [6.7, 7.5], WITHIN_MM: [1.5, 3.4], MEL: [0.88, 0.86], TONE: [0.15, 0.42], BLOOD: 4.2, DARK: [0.80, 0.69, 0.66], ROUGH: 0.55, WET: 0.62, AO: 0.52 } },

    CARUNCLE: { MEL: [0.80, 0.84], TONE: [0.12, 0.30], BLOOD: [7.0, 7.0], TINT: [1.0, 0.81, 0.77], TINT_DEEP: [1.0, 0.95, 0.93],
        ROUGH: 0.12, GLINT: 0.45, BUMP_MM: 0.0045, SPARK_MM: 0.004, LIGHTS: [[-0.10, 0.38, 0.36, 0.09, 0.62], [0.22, -0.42, 0.09, 0.07, 0.42]], SECOND: 0.35, GRAIN: 0.18, COVER: [0.30, 1.0], FLAT: 0.70 },
    TISSUE_ROUGH: 0.30,
    TEAR_IOR: 1.336,
    TEAR_ROUGH: 0.14,

    TEAR_FADE_MM: [0.5, 1.4],
    RING_MEL: [0.30, 0.10],
    RING_BLOOD: [4.5, 20.0],

    RIM: { TONE: [0.10, 0.20], EDGE: [0.98, 3.2], THROUGH: [0.17, 0.14, 0.13], AO: 0.45, SHOWN: 1.0,

        SHELF: { MEL: 0.90, BLOOD: 2.6, PALE: [0.30, 0.20], WET: [0.62, 3.6], WET_DEEP: [0.80, 4.2], ROWS: [0.5, 1.6], OPEN: 0.85,

            GLINTS: [0.55, 3.35, 0.45, 1.15], TEARS: 0.30,

            WHITE: [0.56, 0.49, 0.455], TIP: [1.10, 0.93, 0.88], ROSE: [1.06, 0.89, 0.80], RED: [0.35, 0.95],
            EYE: { 0: [5, .55, .35], 1: [5, .55, .35], 2: [4.5, .55, .38], 3: [2.4, .70, .56], 4: [1.0, .92, .80], 5: [0.4, 1, .90], 14: [0.3, .80, .68], 15: [0.7, .64, .48], 16: [1.3, .42, .25], 17: [2.0, .25, .14], 18: [2.7, .18, .09], 19: [3.3, .15, .07], 20: [3.6, .11, .06], 21: [4.2, .11, .06],
                ...Object.fromEntries([22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33].map((u) => [u, [5, .13, .07]])), 34: [5, .18, .10], 35: [5, .25, .14], 36: [5, .33, .19], 37: [5, .41, .24], 38: [5, .48, .29], 39: [5, .53, .33] },

            DULL: 0.8, MACHINE: 0.45, ROUND: 0.9, MARGIN: { SHARE: 0.9, FACE: [0.15, 0.6], R: [15.0, 17.5] },
            FALL: { '-6': [-.15, -.2, 0], '-5': [-.25, -.5, 0], '-4': [-.28, -.55, .1], '-3': [-.28, -.5, .3], '-2': [-.25, -.48, .39], '-1': [-.2, -.72, .28], 0: [-.1, -.92, .02], 1: [-.05, -.83, .02], 2: [0, -.3, 0], 3: [0, -.15, -.1] }, WITH: [0, .25, .55, .85, 1] },

        WHITE: [0.10, 0.20], WALLS: 1.8, LAMP: 1.0,

        UNDER: 0.8, UNDER_AT: [0.42, 0.28],

        ROWS: [0.6, 2.4], FOLD_W: [0.50, 0.92],

        MAP: [0.95, 2.6, 0.7], DRY: 0.8,

        LINE: 0.87,

        OVER: [0.07, 0.24], LEAN: 0.30,

        RISE: [.10, .20, .17, .155, .145, .14, .14, .145, .16, .19, .23, .28, .30, .22, .10], WITH: [1, 1, .6, .2, 0],

        COVER: 0.72, OPEN: 0.35, PALE: 0.42, PALE_TO: 2.6,

        BEHIND: [-0.30, -0.05],

        ECHO: { AT: [-13.6, 0.3], R: [5.0, 3.6], FROM: 0.22, PER: 2.0, FACE: [0.25, 0.80] } },
    RING_AO_FLOOR: 0.75,

    WET_AO_FLOOR: 0.40,

    RING_SHADOW_LIFT_MM: 1.4,

    AO_BOUNCE: true,

    MOTTLE: { VOL_MM: [0.30, 1.21, 4.83], BLOOD: [0.06, 0.04, 0.03], MEL: [0.02, 0.01, 0.0], DEEP: { TONE: [0.24, 0.45], STRONG: 1.8, YEARS: { FIELD: 0.36, MARKS: 14.0, EDGE: [0.28, 0.92] },
        SCALP: { LOG: [-0.0235, -0.2118], FROM: 0.05, TO: 1.84, LEAN: 0.68, BACK: -58.0, STEP: 0.06 }, JAW: 0.7, FOLD: [-0.13, 0.7], GRAIN: { AT: 0.12, EVEN: 0.08, NEAR: [0.0, 0.57], FAR: [0.9, 2.4], OPEN: [0.62, 0.80], FLAT: [0.0045, 0.010], SHADE: [0.8, 6.0], BODY: [0.7, 0.020, 0.045], YOUNG: [8, 20, 0.35] } } },

    FRECKLE: { CELL: 1.9, R: [0.20, 0.94], D_CM2: 48.0, MEL: 0.36, BLOOD: 0.12, LAYERS: 3, WARP_MM: 0.10, EDGE_MM: 0.30,
        LARGE: { CELL: 3.4, R: [0.75, 1.65], SHARE: 0.10 } },
    SPOT_FINE_MM: 0.11,

    MOLE: { CELL: 14.0, R: [1.0, 3.0], ZONE_GAIN: 2.0, AREA_CM2: 17000.0, MEL: [1.9, 2.9], MEL_CAP: 0.45, BLOOD: 0.90, H: 0.05, WARP_MM: 0.04, EDGE_MM: 0.14 },

    SPOT_LAW: { K: [4.0, 5.9, 9.0], CAP: 0.15, MOLE: 0.14 },

    MICRO_SHADOW: true,
    MICRO_SHADOW_AO: [0.10, 0.60],
    MICRO_SHADOW_BIAS: 1.0,
    MICRO_SHADOW_LOD_MIN: 2.5,

    MICRO_SHADOW_FLOOR: 0.5,
    AO_FLOOR: 0.30,

    FOLD_MEL: 0.0,

    VEIN: { TINT: [0.80, 0.94, 0.985], MEL: [0.06, 0.20] },

    BROW: { MAX: 0.85, STREAK: 0.5, STREAK_MM: [5.0, 0.7], STREAK_FADE: [0.22, 0.55], FAN: [0.95, -0.25], FAN_X: [10.0, 48.0] },

    LIP: { ZONE: [0.8475, 0.909], TINT: [1.04, 0.92, 1.12] },

    SCREEN_AO: { WEIGHT: 0.5 },

    TRANS_STRETCH: { S: [1.6, 2.6], MM: 9.0 },

    SQUEEZED_NORMAL: { TOL: 1e-3, JOINTS: ['helper_throat', 'helper_chin', 'helper_pit', 'helper_hyoid'] },

    SKULL: { AT: [0.0, 0.058, -0.088], R: [0.073, 0.103, 0.096], SHUT: [0.80, 0.97] },
    MOUTH: {
        ON: true,
        WET_MASK: [0.35, 0.75],
        NEAR_M: [0.095, 0.085],
        ABOVE_M: [0.025, 0.035],

        DEEP_ABOVE_M: [0.012, 0.016],
        DEEP_BELOW_M: [0.024, 0.030],

        SIDE_M: [0.0015, 0.005],

        BOUNCE_ALBEDO: 0.55,

        LIP_MIN_MM: 8.0,

        INNER_MEL: 0.6,
        INNER_ROUGH: 0.24,

        INNER_SMOOTH: 0.9,
        MUCOSA_BLOOD: 2.2,

        TONGUE: { mel: 0.03, blood: 28.0, rough: 0.42, spec: 0.8, wrap: [0.45, 0.22, 0.14] },
        GUMS: { mel: 0.15, blood: 24.0, rough: 0.30, wrap: [0.35, 0.16, 0.10] },

        NEAR_FLOOR: 0.45,
        NEAR_FLOOR_M: [0.004, 0.040],

        TEETH_ROUGH: 0.35,

        TEETH_FLOOR_M: [0.004, 0.080],

        ROLL_SPEC: [-0.30, 0.10],
        ROLL_SPEC_OPEN_M: [0.0005, 0.0015],

        ROLL_AO: 0.85,

        ROLL_DIRECT: 0.9,

        CORNER: { blood: 5.0, mel: 0.5, ao: 0.35, rough: 0.55 },

        WALL_DEEP: 0.1,
        WALL_DEEP_M: [0.010, 0.040],

        SHUT_M: [0.00002, 0.0002],

        CONTACT_AO: 0.78,
        CONTACT_M: [0.006, 0.010],

        WALL_SIDE: [0.55, 0.95],
        WALL_SIDE_AO: 0.4,

        TEETH_DEEP: { M: [0.010, 0.030], SIDE: [0.70, 1.30], tint: [0.84, 0.79, 0.78], direct: 0.56, ambient: 0.92 },

        TISSUE_DEEP: { M: [0.006, 0.038], front: 0.85, direct: 0.28 },
        TISSUE_SCATTER: { TAPS: 8 },
        DEBUG: null,
    },

    NOSTRIL: { F: { AT: [6.5, 1485.6, 154.1], HALF: [5.8, 5.2, 8.0] }, M: { AT: [8.2, 1610.7, 163.7], HALF: [6.8, 5.2, 9.0] }, AO: [0.36, 0.70], LEFT: 0.30 },
    IRIS: { COLLARETTE: [0.24, 0.40], LIMBAL: [0.80, 0.45], RUFF: [0.05, 0.55], CONTRAST: 1.15, LIGHT: 0.62 },

    SCLERA: { AT: [0.50, 0.97], CORNER: [0.86, 0.74, 0.68], VESS: 0.55, VESS_TINT: [0.78, 0.42, 0.38], VESS_F: 0.50, VESS_W: 0.07 },

    R5A: {

        T1: { LOD: 4.0, PIVOT: 0.57, GAIN: 1.8, MIN: 0.40, MAX: 0.80 },

        T2: { K: [0.0, 0.32], CMIN: 0.506, POW: 1.93, LOD_MIN: 1.0 },

        T3: { STRENGTH: 0.10, TINT: 0.5, ROUGH: 0.45, MEL: [-0.45, -0.25], FRES: 1.0, FADE: [1.5, 3.0] },

        T4: { LOD: 4.0, IN: [0.8475, 0.9089], DRY: 0.06, ZONE: [0.8602, 0.9435], TINT: [1.12, 0.85, 1.12] },

        T5: { GAIN: 0.6, CAP: { HEAD: 0.5, BODY: 1.0 }, REF: { HEAD: 1.9, BODY: 0.6 }, THIN: 0.35, THIN_MM: [6.0, 14.0],
            LIP_B: [3.0, 3.4] },

        T6: { MIN_MM: 3.0 },

        T7: { SIZE: 1024, TILE_MM: 30.0, CELL_MM: 0.16, TILT_DEG: 20.0, STRENGTH: 0.35, SEED: 24601 },
    },

    LOOK: {

        LIP: { CODE: [0.5707, 0.9530], SKIN_MEL: 0.86, SKIN_BLOOD: 1.8, BLOOD: 11.0, LEVEL: 1.12,
            MEL: [0.24, 0.56, 0.93, 1.0], INNER: [0.02, 0.14], INNER_MEL: 0.8, INNER_BLOOD: 1.6,
            EDGE_LOD: 5.0, EDGE_NOISE: 0.03, EDGE_NOISE_MM: 1.3, WIDE: [0.30, 0.90],
            COVER_LOD: 4.0, COVER: [0.75, 0.84], GLOSS_ROUGH: 0.16 },

        EYE: { SHELL: 0.85, SCLERA: [0.80, 0.74, 0.64], MEL: [0.16, 0.62] },

        SHOWN: { FROM: 0.32, POW: [0.20, 0.20, 0.14] },

        DARK_YELLOW: { FROM: 0.39, PER: 1.8, MOST: 0.35, K: [0.0, 0.14, 1.0] },
    },

    SKIN1: {

        DIFF: { MM: [4.5, 1.3, 0.8], SHARP: [0.25, 0.55, 0.75] },

        WRINKLE: { SLOPE: 0.8, HOLD: 0.55, SOFT: 0.30, MEL: 0.05, BLOOD: 0.04, CAV: 0.5, AO: 0.25 },

        AGE: { AGE0: 29, KNOTS: [18, 30, 45, 65, 80, 95],
            LINES: { forehead: [0.0, 0.06, 0.40, 0.62, 1.0, 1.15], glabella: [0.0, 0.03, 0.30, 0.60, 1.0, 1.10],
                crow: [0.0, 0.07, 0.46, 0.68, 1.0, 1.15], eye: [0.02, 0.09, 0.42, 0.66, 1.0, 1.15],
                cheek: [0.0, 0.03, 0.36, 0.56, 1.0, 1.15], mouth: [0.0, 0.03, 0.28, 0.55, 1.0, 1.15],
                neck: [0.03, 0.08, 0.34, 0.62, 1.0, 1.15],

                hands: [0.0, 0.03, 0.20, 0.60, 1.0, 1.15], forearms: [0.0, 0.0, 0.12, 0.50, 1.0, 1.15],
                chest: [0.0, 0.02, 0.15, 0.55, 1.0, 1.10], joints: [0.10, 0.15, 0.30, 0.60, 1.0, 1.10],
                crepe: [0.0, 0.0, 0.10, 0.50, 1.0, 1.15] },
            TEXTURE: [0.0, 0.05, 0.25, 0.60, 1.0, 1.10], SPOTS: [0.0, 0.0, 0.12, 0.55, 1.0, 1.10],
            VESSELS: [0.0, 0.0, 0.10, 0.50, 1.0, 1.10], UNDER: [0.0, 0.05, 0.25, 0.60, 1.0, 1.10],
            LIPS: [0.0, 0.0, 0.15, 0.55, 1.0, 1.10], THIN: [0.0, 0.0, 0.15, 0.55, 1.0, 1.15], TONE: [0.0, 0.05, 0.25, 0.60, 1.0, 1.10],

            GAIN: 0.45, DRY: 0.07, TILE: 0.6, UNDER_BLOOD: 0.46, UNDER_MEL: 0.11, LIP_BLOOD: -0.55, VEIN: 1.5, MOTTLE: 1.2,

            DEEP_LINES: { AGE: [40, 50, 65, 80, 95], AT: [0.0, 0.34, 0.74, 1.0, 1.15] },

            DEEP: { KEY: [0.20, 0.62], LATE: 9, LINES: 0.35, SPOTS: 0.75, VESSELS: 0.85, TONE: 0.9, UNDER: -0.5 } },

        SPOT: { D_CM2: 0.55, CELL: 12.0, R: [0.8, 2.6], MEL: 0.48, WARP_MM: 1.3, EDGE_MM: 0.9 },

        VESSEL: { MM: 2.4, W: 0.055, BLOOD: 1.5, FLUSH: 0.45, FADE: [0.25, 0.6] },

        OIL: { GAIN: 0.5, BASE: 0.35 },

        THIN_LOD: 5.0,

        FUZZ_DEEP: { KEY: [0.20, 0.62], GAIN: 1.6 },

        CAVITY: { K: [0.0, 0.64], CMIN: 0.64, CMIN_DEEP: 0.90 },
    },

    SKIN2: {

        ZONE: { BLOOD: { cheek: 1.3, nose: 0.65, bridge: 0.40, chin: 1.0, ear: 0.5, forehead: -0.25, temple: -0.10 },
            MEL: { forehead: 0.03 },

            DEEP: { KEY: [0.20, 0.62], BLOOD: 0.5, CALM: 0.5, MAP: -0.20, MEL: { centre: -0.16, rim: 0.18, perioral: 0.16 } },

            FLUSH: { KEY: [0.14, 0.30], LESS: 0.8, SOFT: { BLOOD: 0.88, YELLOW: 7.5, MOST: 0.12, UPPER: [39.0, 34.0], EYE: 1.4, LOWER: [34.0, 38.0], SHARE: 0.45 } },
            UNEVEN: [0.16, 0.10] },

        UNDER: { COOL: [0.91, 0.95, 0.99], BLOOD: 0.10, MEL: 0.10, MEL0: 0.06, MEL_KEY: [0.12, 0.36], TEMPLE: 0.45,
            LID: [0.0, 0.10], LID_COOL: 0.6, RIM: [0.22, 0.06], INNER: [0.28, 0.08], DEEP_OFF: 1.0 },

        BEARD: { DEFAULT: { M: 0.6, F: 0.0 }, SHADE: [0.34, 0.335, 0.32], WASH: 0.6, DENSE: 0.6,
            DOT: { CELL: 0.56, R: [0.035, 0.06], DARK: 0.85, LAYERS: 2, HALO: [3.0, 0.32] },
            CHIN_BLOOD: -0.5 },

        PENUMBRA: { OFF_MM: 25.0, TAPS: 20, SPREAD: [7.0, 1.67, 0.84] },

        LIP: { BASE: 0.22, GRAD_BLOOD: 0.30, GRAD_MEL: 0.0, LINE: [0.0, 0.0], UPPER: [0.06, 0.03], OUTER: -0.05, DEEP: 0.3,
            LEVEL: [0.6, 1.0] },

        MARK: { D_CM2: 0.004, CELL: 9.0, R: [0.30, 0.90], MEL: [0.55, 1.1], EDGE_MM: 0.22 },

        FRECKLE: { SADDLE: [0.12, 1.25] },

        GLOSS: { KEYS: [0.0575, 0.188, 0.365, 0.556], SPEC: [1.0, 1.0, 0.9, 0.50], ROUGH: [0.95, 0.95, 1.02, 1.10],
            MIX: [0.70, 0.72, 0.85, 0.85], VAR: 5.0, ZONE: { forehead: 1.10, nose: 0.92, cheek: 1.0, chin: 1.0 },

            BROW: { KEY: [0.24, 0.42], LESS: 0.85 } },

        PORE: { SHADE: 0.24, UP: 2.0, LOD: 4.0, CAV_AO: { HEAD: 0.14, BODY: 0.30 }, OPEN: [0.60, 0.85] },
        DEBUG: null,
    },

    PORES: { TILE: { SPACE: 1.48, LOOSE: 0.50, R: [0.17, 0.50, 1.9], LONG: 0.55, DEEP: 0.17, CORE: 0.60, SWELL: [0.005, 0.70, 0.30], SEED: 797 }, SLOPE: 2.0, SLANT: { M: 0.60, F: 0.95 }, MID: 14.0, LEVEL: [0.25, 26.0], TOP: [34.0, 48.0, 0.45], HERS: [0.473, 0.962, 0.084, 0.660], NECK: { M: [0.155, 0.535], F: [0.083, 0.504], BY: 1.35, FROM: [-95.0, -122.0] }, MADE: 0.70,
        WIDER: { M: [0.613, 0.228], F: [0.708, 0.377], BY: [0.76, 1.20], OVER: [36.0, 96.0] }, YEARS: [0.86, 0.26, -0.42, -0.30],
        WHERE: { all: 0.80, nose: 0.0, bridge: -0.28, saddle: 0.30, chin: 0.82, forehead: 0.0, perioral: 0.34, temple: -0.62, eye: -0.64, ear: -0.66, underJaw: -0.10, body: 0.45 }, TINT: [0.26, 0.58, 0.71], GLEAM: 0.6, NEAR: [0.10, 0.50, 0.35], SKY: 0.42, HER: [0.92, 0.72], TIP: { M: 0.88, F: 1.06 },
        LEATHER: { BY: [1.0, 1.75, 1.4], FROM: [0.12, 0.42] }, DEEP: 0.35, FILM: 0.55, SIDE: { AT: [4.0, 8.0], YEARS: [0.08, 0.25], LIKE: [0.74, 0.36] }, NONE: { MEL: { HEAD: [0.4625, 0.479], BODY: [0.478, 0.494] }, LIP: [0.74, 0.86], LID: [0.20, 0.50], LEFT: [0.80, 0.07, 1.045, 0.80], ROUGH: [1.095, 1.095, 1.039, 1.0] }, SHADE: { AT: [0.028, 0.062, 0.076], TONE: [0.15, 0.45] } },
};

export function skinAgeWeights(age, melanin = 0.1045, o = {}) {
    const A = K.SKIN1 && K.SKIN1.AGE;
    if (!A) return { wrA: [0, 0, 0, 0], wrB: [0, 0, 0, 0], bodyA: [0, 0, 0, 0], bodyB: [0, 0, 0, 0], ageA: [0, 0, 0, 0], ageB: [0, 0, 0, 0], cloud: [1, 0, 0, 1], onDeep: [0, 0, 0, 0] };
    const yrs = Number.isFinite(age) ? age : A.AGE0;
    const at = (row, y) => {
        const k = A.KNOTS;
        if (y <= k[0]) return row[0];
        for (let i = 1; i < k.length; i++) if (y <= k[i]) return row[i - 1] + (row[i] - row[i - 1]) * (y - k[i - 1]) / (k[i] - k[i - 1]);
        return row[row.length - 1];
    };
    const t = Math.min(1, Math.max(0, (melanin - A.DEEP.KEY[0]) / (A.DEEP.KEY[1] - A.DEEP.KEY[0])));
    const deep = t * t * (3 - 2 * t);
    const yl = yrs - A.DEEP.LATE * deep, kl = (1 - A.DEEP.LINES * deep) * (o.lines ?? 1);
    const L = (n) => at(A.LINES[n], yl) * kl;

    const DL = A.DEEP_LINES;
    let old = 0;
    if (DL && yl > DL.AGE[0]) {
        old = DL.AT[DL.AT.length - 1];
        for (let i = 1; i < DL.AGE.length; i++) if (yl <= DL.AGE[i]) { old = DL.AT[i - 1] + (DL.AT[i] - DL.AT[i - 1]) * (yl - DL.AGE[i - 1]) / (DL.AGE[i] - DL.AGE[i - 1]); break; }
        old *= kl;
    }

    const cap = K.SPOT_LAW ? K.SPOT_LAW.CAP / melanin : 1, y30 = Math.min(yrs, A.KNOTS[1]); let tone = at(A.TONE, yrs) * (1 + A.DEEP.TONE * deep);
    if (cap < 1 && yrs > y30) tone = at(A.TONE, y30) * (1 + A.DEEP.TONE * deep) + (at(A.TONE, yrs) - at(A.TONE, y30)) * cap;

    const MD = K.MOTTLE.DEEP, ease = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
    const brown = MD && cap < 1 ? ease(K.SPOT_LAW.CAP, MD.TONE[0], melanin) : 0, full = brown && ease(K.SPOT_LAW.CAP, MD.TONE[1], melanin), years = brown && brown * (at(A.TONE, yrs) - at(A.TONE, y30));
    const calm = brown && (1 + A.MOTTLE * at(A.TONE, y30) * (1 + A.DEEP.TONE * deep)) / (1 + A.MOTTLE * tone);
    const cloud = [1 - brown, brown && brown * Math.LN2 * (1 + (MD.STRONG - 1) * full) * calm, brown, brown ? 1 - brown * (1 - cap) * MD.JAW : 1], onDeep = brown ? [MD.GRAIN.AT * full * (MD.GRAIN.YOUNG[2] + (1 - MD.GRAIN.YOUNG[2]) * ease(MD.GRAIN.YOUNG[0], MD.GRAIN.YOUNG[1], yrs)), years * MD.YEARS.FIELD, years * MD.YEARS.MARKS, 0] : [0, 0, 0, 0];

    const R = o.own?.region || [1, 1, 1, 1, 1, 1];
    return { wrA: [L('forehead') * R[0], L('glabella') * R[1], L('crow') * R[2], L('eye') * R[3]], wrB: [L('cheek') * R[4], L('mouth') * R[5], L('neck') * (o.own?.neckMap ?? 1), 0],
        bodyA: [L('hands'), L('forearms'), L('chest'), L('neck') * (o.own?.neckMap ?? 1)], bodyB: [L('joints'), L('crepe'), 0, 0],
        ageA: [at(A.TEXTURE, yrs), at(A.SPOTS, yrs) * (1 - A.DEEP.SPOTS * deep), at(A.VESSELS, yrs) * (1 - A.DEEP.VESSELS * deep),
            at(A.UNDER, yrs) * (1 + A.DEEP.UNDER * deep)],

        ageB: [at(A.LIPS, yrs), at(A.THIN, yrs), tone, L('crow') * (o.own ? o.own.crowAll : 1)], age: yrs, own: old, cloud, onDeep,

        cords: old * Math.min(1, Math.max(0, (yl - NECK.CORDS_AGE[0]) / (NECK.CORDS_AGE[1] - NECK.CORDS_AGE[0]))) };
}

export function skinOptions(skinO = {}, opts = {}) {
    const id = {};
    const age = skinO.age ?? opts.body?.age ?? opts.face?.age ?? null;
    if (age != null) id.skinAge = age;
    if (opts.face && typeof opts.face === 'object') id.skinFace = opts.face;
    if (skinO.lines != null) id.skinLines = skinO.lines;
    if (skinO.oil != null) id.skinOil = skinO.oil;
    if (skinO.shown != null) id.skinShown = skinO.shown;
    if (skinO.pores != null) id.pores = Math.min(1.6, Math.max(0.4, +skinO.pores || 1));
    if (opts.teeth != null) id.teeth = opts.teeth;
    if (opts.pupil != null) id.pupil = opts.pupil;

    if (skinO.zones != null) id.skinZones = skinO.zones;
    if (skinO.underEye != null) id.skinUnder = skinO.underEye;
    if (K.SKIN2 && K.SKIN2.BEARD) id.skinBeard = skinO.beardShade ?? K.SKIN2.BEARD.DEFAULT[/^m/i.test(opts.sex || '') ? 'M' : 'F'];
    return id;
}

function* ownPictures(U, obj) {
    const src = obj.material, M = U.skinMaps, set = src?.userData?.set, sex = M?.meta?.sex, L = M?.meta?.landmarks, R = U.ownLines, N = U.ownNeck;
    if (!K.SKIN1?.AGE?.DEEP_LINES || !M || M.packed !== 2 || !set || M.uv !== src.userData.uv_fingerprint || !M.sets[set]) return;
    if (set === 'HEAD' && src.userData.part !== 'mouth_lining' && R?.own && R.own.gain * R.old > 0 && RELIEF.WINDOW[sex] && L?.HEAD && obj.geometry.index && R.key !== R.own.key) {
        const g = obj.geometry.attributes, own = R.own, T = yield* reliefSteps(sex, { position: g._restbase || g.position, uv: g.uv, index: obj.geometry.index }, L.HEAD);
        R.ready = { key: own.key, data: yield* relieveSteps(T, own) };
    }
    if (N?.own && N.own.gain * N.old > 0 && NECK.AT[sex] && L?.BODY) { const own = N.own, key = `${sex} ${own.neckKey}`; if (N.key !== key && N.ready?.key !== key) N.ready = { key, data: yield* neckSteps(sex, own.neck) }; }
}
const painted = (R, key) => { const r = R.ready; delete R.ready; return r?.key === key ? r.data : null; };
function setOwnLines(U, own, old, cords = 0) {
    setOwnNeck(U, own, old, cords);
    const R = U.ownLines;
    if (!R) return;
    R.own = own; R.old = old;
    R.gain.value = own ? own.gain * old * RELIEF.SLOPE * 255 / 127 : 0.0;
    const on = R.gain.value > 0 && !!R.geo;
    if (on && R.key !== own.key) {
        const T = reliefTable(R.sex, R.geo, R.L);
        if (!R.map) {
            R.map = new THREE.DataTexture(painted(R, own.key) || bakeRelief(T, own), T.W, T.H, THREE.RGFormat, THREE.UnsignedByteType);
            Object.assign(R.map, { name: 'ownLines', minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
        } else bakeRelief(T, own, R.map.image.data);
        R.map.needsUpdate = true;
        R.key = own.key;
    }
    for (const m of R.materials) if (m.agedLines !== on) { m.agedLines = on; m.needsUpdate = true; }
}

function setOwnNeck(U, own, old, cords) {
    const R = U.ownNeck;
    if (!R) return;
    R.own = own; R.old = old; R.out = cords;
    const k = NECK.SLOPE * 255 / 127;
    R.gain.value = own ? own.gain * old * k : 0.0;
    R.cords.value = own ? own.gain * cords * k : 0.0;
    R.body.value = own ? own.gain * old * OLD_SKIN.SLOPE * 255 / 127 * (R.sex === 'F' ? OLD_SKIN.BODY.HER : 1) : 0.0;
    const on = R.gain.value > 0 && !!R.sex, key = own && `${R.sex} ${own.neckKey}`;
    if (on && R.key !== key) {
        if (!R.map) {
            R.map = new THREE.DataTexture(painted(R, key) || bakeNeck(R.sex, own.neck), NECK.SIZE[0], NECK.SIZE[1], THREE.RGBAFormat, THREE.UnsignedByteType);
            Object.assign(R.map, { name: 'ownNeck', minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping });
        } else bakeNeck(R.sex, own.neck, R.map.image.data);
        R.map.needsUpdate = true;
        R.key = key;
    }
    for (const m of R.materials) if (m.agedLines !== on) { m.agedLines = on; m.needsUpdate = true; }
}

const byAge = (m, plain, aged) => THREE.Fn(() => (m.agedLines ? aged() : plain))();

function ownRelief(m, U, slopes, uv, crow, x) {
    const R = U.ownLines, [u0, v0, u1, v1] = RELIEF.WINDOW[R.sex], { vec2, smoothstep, mix, texture, uniform } = THREE;
    return byAge(m, slopes, () => {
        const on = m.userData.faceControls ??= {};
        const squeeze = (s) => smoothstep(0.008, 0.18, on['cheekSquint' + s] ??= uniform(0)).mul(0.54).add(smoothstep(0.02, 0.34, on['eyeSquint' + s] ??= uniform(0)).mul(0.46));
        const deeper = mix(squeeze('Right'), squeeze('Left'), smoothstep(-1.0, 1.0, x)).mul(crow).mul(CREASE.crow.SMILE).add(1.0);
        return slopes.add(texture(R.map, uv.sub(vec2(u0, v0)).div(vec2(u1 - u0, v1 - v0))).rg.sub(128 / 255).mul(R.gain).mul(deeper));
    });
}

function neckRelief(m, U, slopes, st, p) {
    const R = U.ownNeck, A = NECK.AT[R.sex], L = R.L, { vec2, vec3, float, texture, atan, dFdx, dFdy, dot, smoothstep } = THREE;
    return byAge(m, slopes, () => {
        const q = p.z.sub(A.z), r2 = p.x.mul(p.x).add(q.mul(q)).max(100.0), d = p.y.sub(L.ny).add(p.z.sub(L.zf).mul(NECK.LEAN)).sub(A.c), tall = NECK.HI - NECK.LO;
        const px = dFdx(p).toVar(), py = dFdy(p).toVar(), ux = dFdx(st), uy = dFdy(st);

        const by = (f) => vec2(f.x.mul(q).sub(f.z.mul(p.x)).div(r2.mul(2 * Math.PI)), f.y.add(f.z.mul(NECK.LEAN)).div(-tall));
        const t = texture(R.map, vec2(atan(p.x, q).div(2 * Math.PI).add(0.5), float(NECK.HI).sub(d).div(tall))).grad(by(px), by(py)).sub(128 / 255);
        const both = t.xy.mul(R.gain).add(t.zw.mul(R.cords)).toVar(), steep = both.length();

        const g = both.mul(float(0.50).div(steep.max(0.50))).mul(smoothstep(NECK.WIDE[0], NECK.WIDE[1], r2.sqrt()).mul(smoothstep(-14.0, 8.0, d).oneMinus()).oneMinus()), G = vec3(q, 0.0, p.x.negate()).mul(g.x.mul(NECK.R0).div(r2)).add(vec3(0.0, 1.0, NECK.LEAN).mul(g.y));
        const ways = skinWays(px, py, ux, uy);
        return slopes.add(vec2(dot(G, ways.T), dot(G, ways.B)));
    });
}

function skinWays(px, py, ux, uy) {
    const { dot, sign } = THREE, hand = sign(ux.x.mul(uy.y).sub(ux.y.mul(uy.x)));
    const T0 = px.mul(uy.y).sub(py.mul(ux.y)).mul(hand), T = T0.div(T0.length().max(1e-12)).toVar(), B0 = px.mul(uy.x).sub(py.mul(ux.x)).mul(hand), B1 = B0.sub(T.mul(dot(B0, T)));
    return { T, B: B1.div(B1.length().max(1e-12)) };
}

let CREPE = null, HANDS = null;
function bodyCrepe(m, U, slopes, st, p) {
    const R = U.ownNeck, L = R.L, A = OLD_SKIN.ARM[R.sex], K = OLD_SKIN.BODY, [mu, mv] = OLD_SKIN.MM, N = NECK.AT[R.sex], { vec2, vec3, float, texture, atan, dFdx, dFdy, dot, sign, smoothstep, mix, step } = THREE;
    return byAge(m, slopes, () => {
        if (!CREPE) {
            CREPE = new THREE.DataTexture(oldSkinBytes(), OLD_SKIN.W, OLD_SKIN.H, THREE.RGFormat, THREE.UnsignedByteType);
            Object.assign(CREPE, { name: 'oldSkin', minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, needsUpdate: true });
        }
        const px = dFdx(p).toVar(), py = dFdy(p).toVar(), ways = skinWays(px, py, dFdx(st), dFdy(st)), side = sign(p.x).add(0.5).sign(), ax = p.x.mul(side);
        const arm = smoothstep(L.sh - 8.0, L.sh + 46.0, ax).mul(smoothstep(L.ny - 330.0, L.ny - 270.0, p.y)), onArm = step(0.5, arm);

        const a1 = p.y.sub(A[0]), a2 = p.z.sub(A[1]), ar = a1.mul(a1).add(a2.mul(a2)).max(64.0);
        const legs = smoothstep(L.ny - 610.0, L.ny - 470.0, p.y).oneMinus().mul(OLD_SKIN.LEG[0]), b1 = p.z.sub(8.0), b2 = p.x.sub(side.mul(legs)), br = b1.mul(b1).add(b2.mul(b2)).max(400.0);
        const round = mix(atan(b2, b1).mul(100.0), atan(a2, a1).mul(38.0), onArm), along = mix(p.y, ax, onArm);
        const gRound = mix(vec3(b1, 0.0, b2.negate()).mul(float(100.0).div(br)), vec3(0.0, a2.negate(), a1).mul(float(38.0).div(ar)), onArm).toVar(), gAlong = mix(vec3(0.0, 1.0, 0.0), vec3(side, 0.0, 0.0), onArm).toVar();
        const by = (f) => vec2(dot(f, gRound).div(mu), dot(f, gAlong).div(mv));
        const t = texture(CREPE, vec2(round.div(mu), along.div(mv))).grad(by(px), by(py)).rg.sub(128 / 255);
        const fore = smoothstep(L.el - 20.0, L.el + 60.0, ax), palm = smoothstep(L.wr - 25.0, L.wr + 5.0, ax).mul(smoothstep(-0.05, 0.35, a1.div(ar.sqrt())).oneMinus()), sole = smoothstep(4.0, 16.0, p.y).oneMinus();
        const q = p.z.sub(N.z), d = p.y.sub(L.ny).add(p.z.sub(L.zf).mul(NECK.LEAN)).sub(N.c), r = p.x.mul(p.x).add(q.mul(q)).sqrt();
        const neck = smoothstep(NECK.LO, NECK.LO + 20.0, d).mul(smoothstep(NECK.WIDE[0], NECK.WIDE[1], r).mul(smoothstep(-14.0, 8.0, d).oneMinus()).oneMinus());
        const chest = smoothstep(L.ny - 190.0, L.ny - 90.0, p.y).mul(smoothstep(-10.0, 40.0, p.z));
        const much = mix(mix(float(K.rest), float(K.chest), chest), mix(float(K.upper), float(K.fore), fore), onArm).mul(arm.sub(0.5).abs().mul(2.0)).mul(palm.oneMinus()).mul(sole.oneMinus()).mul(neck.oneMinus()).mul(R.body);
        const G = gRound.mul(t.x).add(gAlong.mul(t.y)).mul(much).toVar();

        if (oldHandBytes()) {
            const O = OLD_HAND, [wx, wy, wz] = O.AT[R.sex], [sx, sz] = O.SCALE[R.sex], [x0, x1, z0, z1] = O.WIN, lx = sx * (x1 - x0), lz = sz * (z1 - z0);
            if (!HANDS) {
                HANDS = new THREE.DataTexture(oldHandBytes(), O.W, O.H, THREE.RGBAFormat, THREE.UnsignedByteType);
                Object.assign(HANDS, { name: 'oldHand', minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
            }
            const from = (f) => vec2(f.x.mul(side).div(lx), f.z.div(lz)), X = ax.sub(wx).div(sx);
            const h = texture(HANDS, vec2(ax.sub(wx + sx * x0).div(lx), p.z.sub(wz + sz * z0).div(lz))).grad(from(px), from(py));
            const top = h.a.mul(255.0).sub(128.0).mul(Math.sqrt(sx * sz)), on = smoothstep(O.FROM[0], O.FROM[1], X), back = smoothstep(-7.0, -3.5, p.y.sub(wy).sub(top));
            G.assign(G.mul(on.oneMinus()).add(vec3(h.r.sub(128 / 255).mul(side), 0.0, h.g.sub(128 / 255)).mul(on.mul(back).mul(R.body).mul(O.MUCH * O.SLOPE / OLD_SKIN.SLOPE))));
        }
        return slopes.add(vec2(dot(G, ways.T), dot(G, ways.B)));
    });
}

export const NAILS = {
    AT: { F: [670.9, 1274.9, 24.4], M: [749.1, 1391.7, 21.0] },
    MID: { F: [[150.1, -7.3, 42.2], [162.1, 3.3, -7.1], [152.2, 5.6, -23.9], [116.2, -4.5, -57.6], [54.7, -68.4, 74.2]], M: [[162.0, -9.9, 49.3], [175.7, 2.3, -6.4], [164.3, 4.7, -26.0], [123.9, -7.1, -64.1], [58.9, -73.8, 82.4]] },
    MEL: 0.42, MOONLESS: 0.65, BLOOD: [2.7, 11.0], BACK: [1.12, 2.95], PAD: [0.76, 4.2], ACROSS: [0.781, 0.599, 0.177], MOON: [1.0, 1.17, 1.18], EDGE: [1.16, 1.62, 1.46], ROUGH: 0.62,
};
function nailsAt(sex, melanin, pig, p, fw, plates = null) {
    const N = NAILS, { vec3, vec4, float, mix, smoothstep, step, dot, log2 } = THREE, M = N.MID[sex], short = (x) => +x.toPrecision(5), code = (x) => short(0.5 + Math.log2(x) / K.LOG_RANGE), H = nailsHere(sex, p, fw, { at: N.AT[sex], mid: M, plates });
    const e = vec3(p.x.abs(), p.y, p.z).sub(vec3(...N.AT[sex])).toVar(), a = N.ACROSS, onThumb = smoothstep(-2.5, 2.5, dot(e, vec3(...a)).sub(short(a[0] * M[4][0] + a[1] * M[4][1] + a[2] * M[4][2]))), onFinger = smoothstep(2.0, -2.0, e.z.sub(M[0][2])).mul(0.3).add(0.7);
    const back = mix(mix(onFinger, onThumb, step(e.y, float(-30.0))), float(0.83), H.foot);
    const skin = vec4(pig.r.max(mix(float(code(N.PAD[0])), float(code(N.BACK[0])), back)), pig.g.min(mix(float(code(N.PAD[1])), float(code(N.BACK[1])), back)), pig.ba);
    const bed = vec4(code(N.MEL), log2(melanin.mul(N.BLOOD[1]).add(N.BLOOD[0])).mul(short(1 / K.LOG_RANGE)).add(0.5), 0.0, 0.0);
    return { ...H, moon: H.moon.mul(smoothstep(PLATE.DEEP[0], PLATE.DEEP[1], melanin).mul(N.MOONLESS).oneMinus()), pig: mix(mix(pig, skin, H.fold), bed, H.on) };
}

export function applySkinOptions(U, skinO = {}) {

    if (skinO.zones != null && U.skinZones) U.skinZones.value = skinO.zones;
    if (skinO.shown != null && U.skinShown) U.skinShown.value = skinO.shown;
    if (skinO.underEye != null && U.skinUnder) U.skinUnder.value = skinO.underEye;
    if (skinO.beardShade != null && U.skinBeard) U.skinBeard.value = skinO.beardShade;
    if (skinO.age != null && U.teethTint) setTeeth(U, U.teeth.asked, skinO.age);
    if (skinO.age != null && U.pupilAsked) setPupil(U, U.pupilAsked.mm, skinO.age);
    if (!U.skinWrA) return;
    if (skinO.oil != null) U.skinOil.value = skinO.oil;
    if (skinO.pores != null && U.pores) U.pores.value = Math.min(1.6, Math.max(0.4, +skinO.pores || 1));
    if (skinO.lines != null) U.skinWrA.lines = skinO.lines;
    if (skinO.age != null) U.skinWrA.age = skinO.age;
    if ('face' in skinO) U.skinWrA.face = skinO.face;
    if (U.skinSides) { const c = coloursOf(U.skinWrA.face, U.skinWrA.age) || { one: [0, 0, 0, 0], two: [0, 0] }; U.skinSides.value.set(...c.one); U.skinSides2.value.set(...c.two); }
    const own = linesOf({ ...(U.skinWrA.face || {}), age: U.skinWrA.age });
    const w = skinAgeWeights(U.skinWrA.age, U.melanin.value, { lines: U.skinWrA.lines, own });
    setOwnLines(U, own, w.own, w.cords);
    U.skinWrA.restBrow = w.wrA[1];
    if(U.browRest712)U.browRest712.value=w.wrA[1];
    U.skinWrA.value.set(...w.wrA); U.skinWrB.value.set(...w.wrB); U.skinAgeA.value.set(...w.ageA); U.skinAgeB.value.set(...w.ageB);
    U.skinWrBodyA.value.set(...w.bodyA); U.skinWrBodyB.value.set(...w.bodyB);
    if (U.skinCloud) { U.skinCloud.value.set(...w.cloud); U.skinDeep.value.set(...w.onDeep); }
}

function halfTexture(bytes, w, h) {
    const u16 = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
    if (u16.length !== w * h * 4) throw new Error(`[human_skin] LUT: ${u16.length} halves, expected ${w * h * 4}`);
    const t = new THREE.DataTexture(new Uint16Array(u16), w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.generateMipmaps = false;
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
}

export function skinLUT(assets) {

    return {
        albedo: halfTexture(assets.albedo, 64, 64),
        trans: halfTexture(assets.trans, 64, 2),
        preint: halfTexture(assets.preint, 64, 64),

        lip: assets.lip ? halfTexture(assets.lip, 64, 64) : null,
    };
}

export function humanUniforms(opts = {}) {
    const U = THREE.uniform;
    const seed = opts.seed ?? 0;
    return {
        melanin: U(opts.melanin ?? 0.1045),
        blood: U(opts.blood ?? 0.00184),
        tint: U(new THREE.Color(opts.tint ?? 0xffffff)),
        flush: U(opts.flush ?? 0.0),

        mottle: U(opts.mottle ?? 1.0),
        vein: U(opts.vein ?? 1.0),

        brow: U(opts.brow ?? 1.0),
        browHair: U(new THREE.Color(...(opts.browHair ?? [0.55, 0.47, 0.42]))),
        browMid: U(new THREE.Vector4(1, 1, 1, 0)),

        browMax: U(opts.browMax ?? (K.BROW ? K.BROW.MAX : 0.85)),
        shellLash: U(opts.shellLash ?? K.SHELL_LASH),
        lashRoot: U(new THREE.Color(.19, .13, .12)),

        lip: Object.assign(U(opts.lip ?? 1.0), { byCaller: opts.lip != null }),

        lipMel: U(opts.lipMel ?? -1.0),
        lipstick: U(new THREE.Color(...(opts.lipstick ?? [0.35, 0.02, 0.04]))),
        lipstickAmount: U(opts.lipstickAmount ?? 0.0),
        lipGloss: U(opts.lipGloss ?? 0.0),
        makeup: { on: false, worn: null, map: null, materials: [], shadow: [U(new THREE.Color()), U(new THREE.Vector4())], liner: [U(new THREE.Color()), U(new THREE.Vector4())], blush: [U(new THREE.Color()), U(new THREE.Vector4())] },
        scleraTint: U(new THREE.Color(...(opts.scleraTint ?? [1.0, 1.0, 1.0]))),
        shellTint: U(new THREE.Color(...(opts.shellTint ?? K.SHELL_TINT))),
        teeth: { asked: opts.teeth ?? null, age: opts.skinAge ?? null }, teethTint: U(new THREE.Color(...teethTint(opts.teeth, opts.skinAge))),
        irisLimbal: U(new THREE.Vector2(...(opts.irisLimbal ?? (K.IRIS ? K.IRIS.LIMBAL : [0.80, 0.45])))),
        freckles: U(opts.freckles ?? 0.0),
        moles: U(opts.moles ?? 0.0),
        seedOffset: U(new THREE.Vector3(...seedShift(seed))),

        ...(() => { const c = coloursOf(opts.skinFace, opts.skinAge); return c ? { skinSides: U(new THREE.Vector4(...c.one)), skinSides2: U(new THREE.Vector2(...c.two)) } : {}; })(),
        pores: U(opts.pores ?? 1.0),

        ...(() => {

            const own = linesOf({ ...(opts.skinFace || {}), age: opts.skinAge ?? NaN });
            const w = skinAgeWeights(opts.skinAge, opts.melanin ?? 0.1045, { lines: opts.skinLines, own });
            return { skinWrA: Object.assign(U(new THREE.Vector4(...w.wrA)), { age: w.age, lines: opts.skinLines ?? 1, restBrow: w.wrA[1], face: opts.skinFace || null }),

                ownLines: { gain: U(0.0), own, old: w.own, map: null, key: null, geo: null, sex: null, L: null, materials: [] },
                ownNeck: { gain: U(0.0), cords: U(0.0), body: U(0.0), own, old: w.own, out: w.cords, map: null, key: null, sex: null, L: null, materials: [] },
                browRest712: U(w.wrA[1]),
                skinWrB: U(new THREE.Vector4(...w.wrB)), skinAgeA: U(new THREE.Vector4(...w.ageA)),
                skinAgeB: U(new THREE.Vector4(...w.ageB)), skinWrBodyA: U(new THREE.Vector4(...w.bodyA)),
                skinWrBodyB: U(new THREE.Vector4(...w.bodyB)), skinCloud: U(new THREE.Vector4(...w.cloud)), skinDeep: U(new THREE.Vector4(...w.onDeep)) };
        })(),
        skinOil: U(opts.skinOil ?? 0.5),
        skinShown: U(opts.skinShown ?? 1.0),
        nail: nailUniforms(),

        skinZones: U(opts.skinZones ?? 1.0),
        skinUnder: U(opts.skinUnder ?? 1.0),
        skinBeard: U(opts.skinBeard ?? 0.0),

        skinBeardHair: U(new THREE.Color(...(opts.skinBeardHair ?? [0.026, 0.013, 0.007]))),
        wet: U(opts.wet ?? 0.0),

        irisL: U(new THREE.Color(opts.irisL ?? opts.iris ?? 0x4a2a14)),
        irisR: U(new THREE.Color(opts.irisR ?? opts.iris ?? 0x4a2a14)),

        irisInnerL: U(new THREE.Color(...(opts.irisInnerL ?? opts.irisInner ?? [1.0, 1.0, 1.0]))),
        irisInnerR: U(new THREE.Color(...(opts.irisInnerR ?? opts.irisInner ?? [1.0, 1.0, 1.0]))),
        pupil: U(pupilAt(opts.pupil, opts.skinAge)), pupilAsked: { mm: opts.pupil ?? null },
        spiral: U(opts.spiral ?? 0.0),
        eyeGlow: U(opts.eyeGlow ?? 0.0),
        t: U(0.0),

        mouthC: U(new THREE.Vector3(0, 0, 0)),
        mouthN: U(new THREE.Vector3(0, 0, 1)),
        mouthU: U(new THREE.Vector3(1, 0, 0)),
        mouthAB: U(new THREE.Vector2(0, 0)),
        mouthOn: U(0.0),
    };
}

export function apertureCalibration(vrmScene) {
    const p = (n) => vrmScene.getObjectByName(n)?.getWorldPosition(new THREE.Vector3());
    const u = p('lip_upper_C'), l = p('lip_lower_C');
    if (!u || !l) return null;
    return { d0: u.distanceTo(l), kw: 0.90, kh: 0.87, c0: 0.0012, back: 0.0012, fwd: new THREE.Vector3(0, 0, 1) };
}
export function setAperture(U, vrmScene, cal) {
    if (!cal) return;
    const g = (n, v) => vrmScene.getObjectByName(n)?.getWorldPosition(v);
    const u = g('lip_upper_C', new THREE.Vector3()), l = g('lip_lower_C', new THREE.Vector3());
    const cl = g('lip_corner_L', new THREE.Vector3()), cr = g('lip_corner_R', new THREE.Vector3());
    const head = vrmScene.getObjectByName('head');
    if (!u || !l || !cl || !cr) return;

    const sc = vrmScene.getWorldScale(new THREE.Vector3()), size = Math.abs(sc.y - 1) < 1e-9 ? 1 : sc.y;
    const across = cl.clone().sub(cr);
    const width = across.length();
    across.normalize();
    const vert = u.clone().sub(l);
    const gap = Math.max(0.0, cal.kh * (vert.length() - size * cal.d0) - size * cal.c0);
    vert.normalize();
    const n = new THREE.Vector3().crossVectors(across, vert).normalize();

    const fwd = cal.fwd.clone();
    if (head) fwd.applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
    if (n.dot(fwd) < 0) n.negate();
    const c = u.clone().add(l).multiplyScalar(0.5).addScaledVector(n, -size * cal.back);

    c.addScaledVector(across, cl.clone().add(cr).multiplyScalar(0.5).sub(c).dot(across));
    U.mouthC.value.copy(c);
    U.mouthN.value.copy(n);
    U.mouthU.value.copy(across.addScaledVector(n, -across.dot(n)).normalize());
    U.mouthAB.value.set(0.5 * width * cal.kw, 0.5 * gap + 1e-5);
    U.mouthOn.value = 1.0;
}

const SOCKS = new Tables(8), SCALES = new Tables(8), rawOf = (a) => (a ? a.data?.array ?? a.array : null);
export function markMouthSock(mesh) {
    const g = mesh.geometry;
    if (!g || !g.index || !mesh.skeleton || g.attributes.mouthSock) return g?.attributes?.mouthSock ? -1 : 0;
    const bone = (n) => mesh.skeleton.bones.find((b) => b.name === n);
    const bu = bone('lip_upper_C'), bl = bone('lip_lower_C');
    if (!bu || !bl) return 0;
    bu.updateWorldMatrix(true, false);
    bl.updateWorldMatrix(true, false);
    mesh.updateWorldMatrix(true, false);
    const lc = bu.getWorldPosition(new THREE.Vector3()).add(bl.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    const pos = g.attributes.position, idx = g.index.array, n = pos.count;
    const put = (T) => { if (T.k) g.setAttribute('mouthSock', new THREE.BufferAttribute(T.m.slice(), 1)); return T.k; };
    const key = [rawOf(pos), fixed(idx), lc.toArray().join(), mesh.matrixWorld.elements.join()], known = SOCKS.get(key);
    if (known) return put(known);
    key[0] = key[0].slice();
    const par = new Int32Array(n);
    for (let i = 0; i < n; i++) par[i] = i;
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    for (let t = 0; t < idx.length; t += 3) { join(idx[t], idx[t + 1]); join(idx[t + 1], idx[t + 2]); }
    const acc = new Map();
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).sub(lc);
        const r = find(i);
        let a = acc.get(r);
        if (!a) { a = { s: [0, 0, 0], zmax: -1e9, k: 0 }; acc.set(r, a); }
        a.s[0] += v.x; a.s[1] += v.y; a.s[2] += v.z; a.k++;
        a.zmax = Math.max(a.zmax, v.z);
    }
    const sock = new Set();
    for (const [r, a] of acc) {
        const cx = a.s[0] / a.k, cy = a.s[1] / a.k, cz = a.s[2] / a.k;
        if (cz < -0.012 && Math.abs(cx) < 0.05 && Math.abs(cy) < 0.035 && a.zmax < 0.012) sock.add(r);
    }
    if (!sock.size) return put(SOCKS.set(key, { k: 0, m: null }));
    const m = new Float32Array(n);
    let k = 0;
    for (let i = 0; i < n; i++) if (sock.has(find(i))) { m[i] = 1.0; k++; }
    lipsSeen(mesh, lc, m);
    return put(SOCKS.set(key, { k, m }));
}

const LIP_AO = 0.45;
function lipsSeen(mesh, lc, m) {
    const g = mesh.geometry, pos = g.attributes.position, idx = g.index.array, n = pos.count, v = new THREE.Vector3(), P = new Float32Array(3 * n), H = 0.3, NX = 230, NY = 150, Z = new Float32Array(NX * NY), q = new Float32Array(3 * n), near = new Uint8Array(n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).sub(lc).multiplyScalar(1000); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; near[i] = Math.abs(v.x) < 33 && Math.abs(v.y) < 20 && v.z > -24 ? 1 : 0; }
    for (const el of [0, -28, 22]) {
        const c = Math.cos(el * Math.PI / 180), s = Math.sin(el * Math.PI / 180); Z.fill(-1e9);
        for (let i = 0; i < n; i++) { q[3 * i] = P[3 * i] / H + NX / 2; q[3 * i + 1] = (P[3 * i + 1] * c - P[3 * i + 2] * s) / H + NY / 2; q[3 * i + 2] = P[3 * i + 1] * s + P[3 * i + 2] * c; }
        for (let t = 0; t < idx.length; t += 3) {
            const a = idx[t], b = idx[t + 1], d = idx[t + 2]; if (!near[a] && !near[b] && !near[d]) continue;
            const ax = q[3 * a], ay = q[3 * a + 1], az = q[3 * a + 2], bx = q[3 * b] - ax, by = q[3 * b + 1] - ay, dx = q[3 * d] - ax, dy = q[3 * d + 1] - ay, ar = bx * dy - by * dx; if (Math.abs(ar) < 1e-9) continue;
            const x0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, dx))), x1 = Math.min(NX - 1, Math.floor(ax + Math.max(0, bx, dx))), y0 = Math.max(0, Math.ceil(ay + Math.min(0, by, dy))), y1 = Math.min(NY - 1, Math.floor(ay + Math.max(0, by, dy)));
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = ((x - ax) * dy - (y - ay) * dx) / ar, f = (bx * (y - ay) - by * (x - ax)) / ar; if (e < 0 || f < 0 || e + f > 1) continue; const z = az + (q[3 * b + 2] - az) * e + (q[3 * d + 2] - az) * f; if (z > Z[y * NX + x]) Z[y * NX + x] = z; }
        }
        for (let i = 0; i < n; i++) { if (!near[i] || m[i]) continue; const x = Math.round(q[3 * i]), y = Math.round(q[3 * i + 1]); if (x < 0 || y < 0 || x >= NX || y >= NY) continue; if (q[3 * i + 2] > Z[y * NX + x] - 0.45) m[i] = -1.0; }
    }
}

export function throughHead(U, Lv) {
    const { float, vec3, vec4, smoothstep, mix, cameraViewMatrix, positionView } = THREE, B = K.SKULL;
    const nv = cameraViewMatrix.mul(vec4(U.mouthN, 0.0)).xyz.normalize(), uv_ = cameraViewMatrix.mul(vec4(U.mouthU, 0.0)).xyz.normalize(), vv = nv.cross(uv_);
    const d = positionView.sub(cameraViewMatrix.mul(vec4(U.mouthC, 1.0)).xyz), own = (v) => vec3(v.dot(uv_), v.dot(vv), v.dot(nv));
    const p = own(d).sub(vec3(...B.AT)).div(vec3(...B.R)), l = own(Lv).div(vec3(...B.R)).normalize(), into = p.dot(l).min(0.0), pp = p.dot(p);
    const near = pp.sub(into.mul(into)).max(0.0).div(pp.clamp(0.04, 1.0)).sqrt();
    return mix(float(1.0), smoothstep(B.SHUT[0], B.SHUT[1], near), U.mouthOn);
}
export function apertureDirect(U, Lv, enamel=false, radius=0.) {
    const { float, vec4, smoothstep, mix, cameraViewMatrix, positionView } = THREE;
    const M = K.MOUTH;
    const Cv = cameraViewMatrix.mul(vec4(U.mouthC, 1.0)).xyz;
    const nv = cameraViewMatrix.mul(vec4(U.mouthN, 0.0)).xyz.normalize();
    const uv_ = cameraViewMatrix.mul(vec4(U.mouthU, 0.0)).xyz.normalize();
    const vv = nv.cross(uv_);
    const P = positionView;
    const ln = Lv.dot(nv);
    const t = Cv.sub(P).dot(nv).div(ln.max(1.0e-4));
    const Q = P.add(Lv.mul(t)).sub(Cv);
    const ex = Q.dot(uv_).div(U.mouthAB.x.max(1.0e-5)), ey = Q.dot(vv).div(U.mouthAB.y.max(1.0e-5));
    let D = float(1.0).sub(smoothstep(0.85, 1.15, ex.mul(ex).add(ey.mul(ey)).sqrt())).mul(smoothstep(0.0, 0.05, ln));

    if (enamel) {

        const distance=t.max(0.).add(.0048).min(.045);
        const extent=eyeLight.size.mul(distance).add(radius).div(U.mouthAB.max(THREE.vec2(.0001))).clamp(.15,2.5);
        const overlap=(x,r)=>smoothstep(r.negate(),r,x.add(1.)).sub(smoothstep(r.negate(),r,x.sub(1.)));
        const window=overlap(ex,extent.x).mul(overlap(ey,extent.y)).mul(smoothstep(.0,.12,ln));
        D=mix(D,window,eyeLight.box.mul(eyeLight.window.x));
    }
    D = mix(D, float(1.0), smoothstep(M.SIDE_M[0], M.SIDE_M[1], P.sub(Cv).dot(nv)));
    return mix(float(1.0), D, U.mouthOn.mul(M.ON ? 1.0 : 0.0)).clamp(0.0, 1.0);
}

function oralReturn(U, occlusion, tint) {
    const d=U.mouthC.sub(THREE.positionWorld);
    const z=d.dot(U.mouthN);
    const r=d.dot(U.mouthU).abs();
    const exposed=THREE.smoothstep(.00085,.0058,U.mouthAB.y)
        .mul(THREE.smoothstep(.001,.009,z))
        .mul(THREE.smoothstep(.032,.084,z).oneMinus())
        .mul(THREE.smoothstep(.033,.057,r).oneMinus())
        .mul(THREE.smoothstep(.017,.063,d.length()).mul(.51).oneMinus())
        .mul(U.mouthOn);
    const lost=THREE.smoothstep(.003,.15,occlusion).oneMinus();
    return tint.mul(exposed.mul(lost));
}

export function apertureVisibility(U, P, N, floorM = null) {
    const { float, sqrt, acos, atan, select, smoothstep, mix, max } = THREE;
    const M = K.MOUTH;
    const d = U.mouthC.sub(P);
    const dist = d.length().max(1.0e-5);
    const L = d.div(dist);
    const cosA = U.mouthN.dot(L).clamp(0.0, 1.0);
    const r2 = U.mouthAB.x.mul(U.mouthAB.y).mul(cosA);
    const s2 = r2.div(r2.add(dist.mul(dist))).clamp(1.0e-6, 0.9999);
    const cosT = N.dot(L).clamp(-1.0, 1.0);
    const sinT = sqrt(float(1.0).sub(cosT.mul(cosT)).max(1.0e-6));
    const x = sqrt(float(1.0).div(s2).sub(1.0));
    const y = x.negate().mul(cosT.div(sinT)).clamp(-1.0, 1.0);
    const sTy = sinT.mul(sqrt(float(1.0).sub(y.mul(y)).max(0.0)));
    const partial = cosT.mul(acos(y)).sub(x.mul(sTy)).mul(s2).add(atan(sTy.div(x.max(1.0e-6)))).max(0.0);
    const full = s2.mul(cosT.max(0.0)).mul(Math.PI);
    let V = select(cosT.mul(cosT).greaterThan(s2), full, partial).div(Math.PI).clamp(0.0, 1.0);

    const side = P.sub(U.mouthC).dot(U.mouthN);
    V = mix(V, float(1.0), smoothstep(M.SIDE_M[0], M.SIDE_M[1], side));

    const FM = floorM || M.NEAR_FLOOR_M;
    if (M.NEAR_FLOOR) {
        let floor = float(M.NEAR_FLOOR).mul(float(1.0).sub(smoothstep(FM[0], FM[1], side.negate())));
        if (M.SHUT_M) floor = floor.mul(smoothstep(M.SHUT_M[0], M.SHUT_M[1], U.mouthAB.y));
        V = max(V, floor);
    }

    const a = 2.0404 * M.BOUNCE_ALBEDO - 0.3324, b = -4.7951 * M.BOUNCE_ALBEDO + 0.6417, c = 2.7552 * M.BOUNCE_ALBEDO + 0.6903;
    V = max(V, V.mul(a).add(b).mul(V).add(c).mul(V));
    return mix(float(1.0), V, U.mouthOn.mul(M.ON ? 1.0 : 0.0)).clamp(0.0, 1.0);
}

export function apertureSpecVis(U, P, N, rough) {
    const { float, sqrt, asin, cos, min, smoothstep, mix, reflect, normalize, cameraPosition } = THREE;
    const M = K.MOUTH;
    const R = reflect(normalize(P.sub(cameraPosition)), N);
    const d = U.mouthC.sub(P);
    const dist = d.length().max(1.0e-5);
    const L = d.div(dist);
    const cosA = U.mouthN.dot(L).clamp(0.0, 1.0);
    const r2 = U.mouthAB.x.mul(U.mouthAB.y).mul(cosA);
    const s2 = r2.div(r2.add(dist.mul(dist))).clamp(1.0e-6, 0.9999);
    const alpha = asin(sqrt(s2));
    const spread = float(rough).mul(M.LOBE_RAD ?? 0.8);
    let S = smoothstep(cos(min(alpha.add(spread), float(1.55))), cos(alpha.mul(0.5)), R.dot(L));
    const side = P.sub(U.mouthC).dot(U.mouthN);
    S = mix(S, float(1.0), smoothstep(M.SIDE_M[0], M.SIDE_M[1], side));
    return mix(float(1.0), S, U.mouthOn.mul(M.ON ? 1.0 : 0.0)).clamp(0.0, 1.0);
}

function shadowLookup(lightNode, builder, coarse = false) {
    const light = lightNode && lightNode.light, shadow = light && light.shadow;
    const map = shadow && shadow.map;
    if (!map || !map.depthTexture) return null;
    const { reference, renderGroup, lightShadowMatrix, normalWorld, vec3, vec4, float, mix } = THREE;
    const full = shadow.filterNode || ({
        [THREE.BasicShadowMap]: THREE.BasicShadowFilter, [THREE.PCFShadowMap]: THREE.PCFShadowFilter,
        [THREE.PCFSoftShadowMap]: THREE.PCFSoftShadowFilter })[builder.renderer.shadowMap.type];
    if (!full) return null;
    const filter = coarse && !shadow.filterNode ? THREE.BasicShadowFilter : full;
    const bias = shadow.biasNode || reference('bias', 'float', shadow).setGroup(renderGroup);
    const nBias = reference('normalBias', 'float', shadow).setGroup(renderGroup);
    const inten = reference('intensity', 'float', shadow).setGroup(renderGroup);
    const M = lightShadowMatrix(light);
    const rev = !!builder.renderer.reversedDepthBuffer;
    return (P) => {
        const sp = M.mul(vec4(P.add(normalWorld.mul(nBias)), 1.0));
        const c = sp.xyz.div(sp.w);
        const coord = vec3(c.x, c.y.oneMinus(), rev ? c.z.sub(bias) : c.z.add(bias));
        const inside = coord.x.greaterThanEqual(0.0).and(coord.x.lessThanEqual(1.0))
            .and(coord.y.greaterThanEqual(0.0)).and(coord.y.lessThanEqual(1.0)).and(coord.z.lessThanEqual(1.0));
        const s = inside.select(filter({ depthTexture: map.depthTexture, shadowCoord: coord, shadow }), float(1.0));
        return mix(1.0, s, inten);
    };
}

class SkinLightingModel extends THREE.PhysicalLightingModel {
    direct({ lightDirection, lightColor, lightNode, reflectedLight }, builder) {
        const S = builder.material.skin;
        if (!S) { super.direct({ lightDirection, lightColor, lightNode, reflectedLight }, builder); return; }

        const { vec2, vec3, float, mix, texture, exp, normalView, normalViewGeometry, positionViewDirection,
            roughness, BRDF_GGX, specularColor, specularF90 } = THREE;
        const diffuseContribution = S.poreLit ? S.diffuse.mul(S.poreLit) : S.diffuse;
        const L = lightDirection;

        let mD = S.mouthDirectFn ? mix(float(1.0), S.rollLit ? S.mouthDirectFn(L).max(S.rollLit) : S.mouthDirectFn(L), S.mouthMask) : null;
        if (mD && S.mouthShade) mD = mD.mul(S.mouthShade);

        if (mD && S.lipBehind) mD = mD.mul(S.lipBehind(L));

        if (S.headBehind && lightNode?.light && !lightNode.light.castShadow) { const behind = S.headBehind(L); mD = mD ? mD.mul(behind) : behind; }
        if (mD) lightColor = lightColor.mul(mD);
        const baseLight = lightNode && lightNode.baseColorNode ? (mD ? lightNode.baseColorNode.mul(mD) : lightNode.baseColorNode)
            : null;

        const nG = S.nGeo || normalViewGeometry;
        const nD = normalView;

        const agree = THREE.smoothstep(0.25, 0.75, nG.dot(nD));

        const ndl = (w, c) => mix(nD, S.nDiff ? mix(S.nDiff[c], nD, K.SKIN1.DIFF.SHARP[c]) : mix(nG, nD, w), agree)
            .normalize().dot(L).mul(0.5).add(0.5);
        const y = S.curv;

        let diffLight = lightColor;
        const hasShadow = !!(lightNode && lightNode.baseColorNode && lightNode.shadowNode);

        const dotNL = nD.dot(L).clamp();

        let aoMS = K.MICRO_SHADOW && S.aoDirect ? THREE.smoothstep(K.MICRO_SHADOW_AO[0], K.MICRO_SHADOW_AO[1], S.aoDirect)
            : null;
        if (aoMS && S.msFloor) aoMS = aoMS.max(S.msFloor);
        const ms = aoMS ? nG.dot(L).abs().add(aoMS.mul(aoMS).mul(2.0)).sub(1.0).clamp() : null;
        const r0 = roughness.mul(K.LOBE0).clamp(0.045, 1.0);
        const r1 = roughness.mul(K.LOBE1).clamp(0.045, 1.0);

        const f90 = K.F90_HONOUR ? specularF90 : float(1.0);

        const szS = K.LIGHT_SKIN_SPECULAR ? lightNode?.light?.userData?.skinSpecularSize : undefined;
        const szK = typeof szS === 'number' && Number.isFinite(szS) && szS > 0.0 ? Math.min(szS, 2.0) : 0.0;
        const widen = (r) => (szK > 0.0 ? r.mul(r).add(szK * 0.5).min(1.0).sqrt() : r);
        const skS = K.LIGHT_SKIN_SPECULAR ? lightNode?.light?.userData?.skinSpecular : undefined;
        const specK = typeof skS === 'number' && Number.isFinite(skS) ? Math.min(Math.max(skS, 0.0), 1.0) : 1.0;

        const lobeMix = S.lobeMix || float(K.LOBE_MIX);

        let core=widen(r0);
        if (S.faceFilm && szK>0) {
            const variance=r0.pow2().pow2().add(.25*szK*szK);
            const cut=variance.min(1.).pow(.25);
            core=mix(core,cut,S.faceFilm.mul(.9));
        }
        let spec = BRDF_GGX({ lightDirection: L, f0: specularColor, f90, roughness: core })
            .mul(lobeMix).add(BRDF_GGX({ lightDirection: L, f0: specularColor, f90,
                roughness: widen(r1) }).mul(lobeMix.oneMinus()));
        if (S.cavity) spec = spec.mul(S.cavity);
        if (specK < 1.0) spec = spec.mul(specK);

        const size=lightNode?.light?.userData?.skinShadowSize;
        const area=hasShadow && K.SHADOW_SCATTER && K.SKIN2?.PENUMBRA
            && lightNode.light.userData?.portraitWindow && Number.isFinite(size)
            && size>0 && szK>0;
        const shoulder=area ? Math.min(.97,Math.min(size,szK)*8.) : 0;
        const focusSpec=ms ? dotNL.mul(spec).mul(ms) : dotNL.mul(spec);
        if (area) reflectedLight.directSpecular.addAssign(focusSpec.mul(lightColor).mul(1-shoulder));
        else reflectedLight.directSpecular.addAssign(ms ? dotNL.mul(lightColor).mul(spec).mul(ms) : dotNL.mul(lightColor).mul(spec));
        if (S.rootSheen) {

            const at = S.combPoint.sub(vec3(0.,1556.8873,40.5637));
            const down = at.x.sub(at.z.add(35.).mul(13./94.).add(32.));
            const zone = THREE.smoothstep(4.,14.,down)
                .mul(THREE.smoothstep(102.,129.,at.y))
                .mul(THREE.smoothstep(-78.,-39.,at.z))
                .mul(float(1).sub(THREE.smoothstep(56.,82.,at.z)));

            const flow = at.y.add(at.z.mul(.53));
            const dx = THREE.positionView.dFdx(), dy = THREE.positionView.dFdy();
            const grad = dy.cross(nG).mul(flow.dFdx()).add(nG.cross(dx).mul(flow.dFdy()));
            const t = grad.div(grad.dot(grad).max(1.e-20).sqrt());
            const halfVec = L.add(positionViewDirection);
            const c = t.dot(halfVec);
            const shine = exp(c.mul(c).div(halfVec.dot(halfVec).max(1.e-6)).mul(-8.5));
            const tint = mix(vec3(1.), diffuseContribution.div(THREE.max(float(.04),
                THREE.max(diffuseContribution.r, THREE.max(diffuseContribution.g, diffuseContribution.b)))), .39);
            const weight = S.rootSheen.mul(zone).mul(shine).mul(dotNL).mul(tint);
            reflectedLight.directSpecular.addAssign(lightColor.mul(weight));
        }

        if (S.fuzz && specK > 0.0) {
            const rim = nG.dot(positionViewDirection).clamp().oneMinus().pow(S.fuzzFres);
            let fz = nG.dot(L).clamp().mul(lightColor).mul(sheenLobe(nG, L, positionViewDirection, S.fuzzRough))
                .mul(S.fuzz).mul(rim);
            if (specK < 1.0) fz = fz.mul(specK);
            reflectedLight.directSpecular.addAssign(ms ? fz.mul(ms) : fz);
        }
        if (K.SHADOW_SCATTER && hasShadow) {
            const SS = K.SHADOW_SCATTER;
            diffLight = THREE.Fn((_, builder) => {
                const at = shadowLookup(lightNode, builder, SS.COARSE);
                if (!at) {
                    console.warn('[human_skin] the shadow map is not set up yet in this build: a plain penumbra');
                    return lightColor;
                }
                const { positionWorld, normalWorldGeometry, select } = THREE;
                const n = normalWorldGeometry;

                const sg = select(n.z.greaterThanEqual(0.0), float(1.0), float(-1.0));
                const a = float(-1.0).div(sg.add(n.z));
                const b = n.x.mul(n.y).mul(a);
                const T = vec3(float(1.0).add(sg.mul(n.x).mul(n.x).mul(a)), sg.mul(b), sg.negate().mul(n.x));
                const B = vec3(b, sg.add(n.y.mul(n.y).mul(a)), n.y.negate());

                const PN = K.SKIN2 && K.SKIN2.PENUMBRA ? K.SKIN2.PENUMBRA : null;
                const shS = PN ? lightNode?.light?.userData?.skinShadowSize : undefined;
                if (typeof shS === 'number' && Number.isFinite(shS) && shS > 0.0) {
                    const Rp = Math.min(shS, 1.0) * PN.OFF_MM;
                    const Rc = PN.SPREAD.map((v) => Math.sqrt(Rp * Rp + v));
                    const openP = SS.AO ? THREE.smoothstep(SS.AO[0], SS.AO[1], S.aoShadow || S.ao) : float(1.0);

                    const gP = S.cornerSky && lightNode.light.userData?.portraitWindow
                        ? openP.max(S.cornerSky.mul(Math.min(.70,2.65/Rc[0]))) : openP;
                    const acc = [null, null, null], cnt = [0, 0, 0];
                    for (let i = 0; i < PN.TAPS; i++) {
                        const rr = Rc[0] * Math.sqrt((i + 0.5) / PN.TAPS), ang = i * 2.399963229728653;
                        const sj = at(positionWorld.add(T.mul(gP.mul(rr * 1e-3 * Math.cos(ang))).add(B.mul(gP.mul(rr * 1e-3 * Math.sin(ang))))
                            .add(n.mul(gP.mul(gP).mul(rr * rr / (2.0 * SS.CONCAVE_MM) * 1e-3)))));
                        for (let c = 0; c < 3; c++) if (rr <= Rc[c]) { acc[c] = acc[c] ? acc[c].add(sj) : sj; cnt[c]++; }
                    }
                    return baseLight.mul(vec3(acc[0].mul(1.0 / cnt[0]), acc[1].mul(1.0 / cnt[1]), acc[2].mul(1.0 / cnt[2])));
                }
                const ringMean = ([rMM, m, phase]) => {
                    const r = rMM * 1e-3, lift = (rMM * rMM) / (2.0 * SS.CONCAVE_MM) * 1e-3;
                    let acc = null;
                    for (let j = 0; j < m; j++) {
                        const ang = phase + 2.0 * Math.PI * j / m;
                        const sj = at(positionWorld.add(T.mul(r * Math.cos(ang)).add(B.mul(r * Math.sin(ang)))
                            .add(n.mul(lift))));
                        acc = acc ? acc.add(sj) : sj;
                    }
                    return acc.mul(1.0 / m);
                };
                const s0 = vec3(lightNode.shadowNode).x;
                const s1 = ringMean(SS.RINGS[0]), s2 = ringMean(SS.RINGS[1]);

                const g = SS.AO ? THREE.smoothstep(SS.AO[0], SS.AO[1], S.aoShadow || S.ao) : float(1.0);
                const ch = (w) => s0.add(s1.sub(s0).mul(g.mul(w[1]))).add(s2.sub(s0).mul(g.mul(w[2])));
                return baseLight.mul(vec3(ch(SS.W[0]), ch(SS.W[1]), ch(SS.W[2])));
            })();
        } else if (K.PENUMBRA && hasShadow) {

            const sv = vec3(lightNode.shadowNode);
            diffLight = baseLight.mul(vec3(sv.x.pow(K.PENUMBRA[0]), sv.y.pow(K.PENUMBRA[1]),
                sv.z.pow(K.PENUMBRA[2])));
        }

        if(area) {
            const visible=diffLight.b.div(baseLight.b.max(.0001)).clamp();
            const exposed=mix(diffLight,baseLight.mul(visible),THREE.smoothstep(.001,.01,baseLight.b));
            reflectedLight.directSpecular.addAssign(focusSpec.mul(exposed).mul(shoulder));
        }
        let D;
        if (K.PREINT) {
            const dR = texture(S.lut.preint, vec2(ndl(K.DIFF_NORMAL[0], 0), y)).r;
            const dG = texture(S.lut.preint, vec2(ndl(K.DIFF_NORMAL[1], 1), y)).g;
            const dB = texture(S.lut.preint, vec2(ndl(K.DIFF_NORMAL[2], 2), y)).b;
            D = vec3(dR, dG, dB);
        } else {
            D = vec3(nD.dot(L).clamp());
        }
        reflectedLight.directDiffuse.addAssign(ms ? diffLight.mul(D).mul(diffuseContribution).mul(ms).mul(1.0 / Math.PI)
            : diffLight.mul(D).mul(diffuseContribution).mul(1.0 / Math.PI));
        if (S.noseBack && lightNode?.light?.castShadow) reflectedLight.directDiffuse.addAssign((baseLight || lightColor).mul(unreached(diffLight.mul(D), baseLight || lightColor)).mul(S.noseBack(L, lightNode)).mul(S.diffuse).mul(diffuseContribution).mul(1.0 / Math.PI));

        if (!K.TRANS) return;
        let backLight = lightColor;
        if (lightNode && lightNode.baseColorNode) {
            backLight = baseLight;
            if (K.TRANS_SHADOW && lightNode.shadowNode) {
                const { positionWorld, normalWorldGeometry } = THREE;

                const pBack = positionWorld.sub(normalWorldGeometry.mul(S.thickM.add(K.TRANS_PAST_MM * 1e-3)
                    .min(K.TRANS_MAX_MM * 1e-3)));

                if (K.TRANS_LOOKUP) {
                    backLight = THREE.Fn((_, builder) => {
                        const at = shadowLookup(lightNode, builder, K.TRANS_COARSE);
                        return at ? baseLight.mul(at(pBack)) : lightColor;
                    })();
                } else {
                    backLight = baseLight.mul(lightNode.shadowNode.isolate()
                        .context({ shadowPositionWorld: pBack }));
                }
            }
        }
        const E = texture(S.lut.trans, vec2(S.uMel, 0.25)).rgb;
        const k = texture(S.lut.trans, vec2(S.vBlood, 0.75)).rgb;

        const thick = S.lipMask ? S.thickMM.max(S.lipMask.mul(K.MOUTH.LIP_MIN_MM)) : S.thickMM;
        const T = S.through ? E.mul(E).mul(exp(k.mul(thick).negate())).mul(S.through) : E.mul(E).mul(exp(k.mul(thick).negate()));
        const back = nG.negate().dot(L).mul(0.5).add(0.5).clamp().pow(2.0);
        const fwd = positionViewDirection.dot(L.add(nG.mul(0.2)).normalize().negate()).clamp().pow(4.0);
        reflectedLight.directDiffuse.addAssign(backLight.mul(T).mul(back.mul(1.0 / Math.PI).add(fwd.mul(K.TRANS_FWD))));
    }

    ambientOcclusion(builder) {
        const S = builder.material.skin;
        if (!S || !K.AO_BOUNCE) { super.ambientOcclusion(builder); return; }
        const { ambientOcclusion, reflectedLight } = builder.context;
        const { normalView, positionViewDirection, roughness, vec3 } = THREE;
        const dotNV = normalView.dot(positionViewDirection).clamp();
        const aoNV = dotNV.add(ambientOcclusion);
        const aoExp = roughness.mul(-16.0).oneMinus().negate().exp2();
        const aoSpec = ambientOcclusion.sub(aoNV.pow(aoExp).oneMinus()).clamp();
        const x = ambientOcclusion, rho = S.diffuse;
        const a = rho.mul(2.0404).sub(0.3324), b = rho.mul(-4.7951).add(0.6417), c = rho.mul(2.7552).add(0.6903);
        const bounce = a.mul(x).add(b).mul(x).add(c).mul(x).max(vec3(x));
        const lining=builder.material.oralReturn;
        const own = lining ? bounce.add(lining) : bounce;
        const back = S.echo ? rho.dot(vec3(0.2126, 0.7152, 0.0722)).mul(K.RIM.ECHO.PER).add(K.RIM.ECHO.FROM) : null;
        reflectedLight.indirectDiffuse.mulAssign(S.echo ? own.add(back.mul(S.marginEcho ? S.echo.max(S.marginEcho.mul(x.oneMinus())) : S.echo)) : own);

        const sv = S.specVis ? aoSpec.mul(S.specVis) : aoSpec;
        reflectedLight.indirectSpecular.mulAssign(S.cavity ? sv.mul(S.cavity) : sv);
    }

    indirectSpecular(builder) {
        super.indirectSpecular(builder);
        const S = builder.material.skin;
        if (!S || !S.fuzz) return;
        const { iblIrradiance, reflectedLight } = builder.context;
        if (!iblIrradiance) return;
        const nG = S.nGeo || THREE.normalViewGeometry;
        const nv = nG.dot(THREE.positionViewDirection).clamp();
        reflectedLight.indirectSpecular.addAssign(iblIrradiance.mul(S.fuzz).mul(iblSheen(nv, S.fuzzRough))
            .mul(nv.oneMinus().pow(S.fuzzFres)));

    }
}

function honourSpecularNodes(m) {
    if (!m.specularIntensityNode && !m.specularColorNode) return;
    const { float, vec3, min, pow2, mix, materialSpecularIntensity, materialSpecularColor, ior, specularColor,
        specularF90, metalness } = THREE;
    const si = m.specularIntensityNode ? float(m.specularIntensityNode) : materialSpecularIntensity;
    const sc = m.specularColorNode ? vec3(m.specularColorNode) : materialSpecularColor;
    specularColor.assign(min(pow2(ior.sub(1.0).div(ior.add(1.0))).mul(sc), vec3(1.0)).mul(si));
    specularF90.assign(mix(si, 1.0, metalness));
}

export function sheenLobe(nrm, L, V, sheenRough) {
    const { float } = THREE;
    const dotNL = nrm.dot(L).max(1e-3), dotNV = nrm.dot(V).max(1e-3);
    const dotNH = nrm.dot(L.add(V).normalize()).clamp();
    const alpha = float(sheenRough).max(0.07).pow2();
    const invA = float(1.0).div(alpha);
    const sin2h = dotNH.pow2().oneMinus().max(0.0078125);
    const D = invA.add(2.0).mul(sin2h.pow(invA.mul(0.5))).div(2.0 * Math.PI);
    const Vis = float(1.0).div(dotNL.add(dotNV).sub(dotNL.mul(dotNV)).mul(4.0));
    return D.mul(Vis);
}

class SqueezedNormalNode extends THREE.Node {
    static get type() { return 'HumanSqueezedNormalNode'; }

    constructor(mesh, nIn, tol, joints) { super('void'); this.mesh = mesh; this.nIn = nIn; this.tol = tol; this.joints = joints; }
    setup() {
        const { skinning, normalLocal, float, vec4, cross, dot, abs, step, select, normalize } = THREE;
        const sk = skinning(this.mesh);
        const n = sk.bindMatrixNode.mul(vec4(this.nIn, 0.0)).xyz.toVar();
        let acc = null, gate = null;
        for (const c of ['x', 'y', 'z', 'w']) {
            const B = sk.boneMatricesNode.element(sk.skinIndexNode[c]).toVar();
            const c0 = B.element(0).xyz, c1 = B.element(1).xyz, c2 = B.element(2).xyz;
            const l0 = dot(c0, c0), l1 = dot(c1, c1), l2 = dot(c2, c2);
            const off = abs(l0.sub(l1)).add(abs(l1.sub(l2))).add(abs(dot(c0, c1))).add(abs(dot(c0, c2))).add(abs(dot(c1, c2)));
            const w = sk.skinWeightNode[c];
            const t = cross(c1, c2).mul(n.x).add(cross(c2, c0).mul(n.y)).add(cross(c0, c1).mul(n.z)).mul(w);

            const ix = float(sk.skinIndexNode[c]);
            let named = null;
            for (const j of this.joints) { const h = abs(ix.sub(j)).lessThan(0.5); named = named ? named.or(h) : h; }
            const g = w.mul(step(l0.mul(this.tol), off)).mul(select(named, 1.0, 0.0));
            acc = acc ? acc.add(t) : t;
            gate = gate ? gate.add(g) : g;
        }
        const out = sk.bindMatrixInverseNode.mul(vec4(acc, 0.0)).xyz.toVar();

        normalLocal.assign(select(gate.greaterThan(0.0).and(dot(out, out).greaterThan(1e-12)), normalize(out), normalLocal));
    }
    generate() { }
}

export class SkinNodeMaterial extends THREE.MeshPhysicalNodeMaterial {
    static get type() { return 'HumanSkinNodeMaterial'; }
    constructor(params) { super(params); this.skin = null; }
    setupLightingModel() {
        return new SkinLightingModel(false, false, false, false, false, false);
    }
    setupSpecular() {
        super.setupSpecular();
        honourSpecularNodes(this);
    }

    setupLighting(builder) {
        const out = super.setupLighting(builder), SH = K.LOOK && K.LOOK.SHOWN, S = this.skin;
        if (!SH || !S || !S.shown) return out;
        const { vec3, mix, toneMappingExposure } = THREE;
        const c = vec3(out).toVar(), y = c.dot(vec3(0.2126, 0.7152, 0.0722)).max(1.0e-5).toVar();
        const k = vec3((toneMappingExposure ? y.mul(toneMappingExposure) : y).div(SH.FROM)).pow(vec3(...SH.POW)).min(vec3(1.0));
        return mix(vec3(y), c, mix(vec3(1.0), k, S.shown.mul(S.asLit.clamp(0.0, 1.0).oneMinus()))).max(vec3(0.0));
    }

    setupPosition(builder) {
        const o = builder.object, S = K.SQUEEZED_NORMAL;
        const joints = [];
        if (S && o.isSkinnedMesh === true && o.skeleton && builder.hasGeometryAttribute('normal')) {
            o.skeleton.bones.forEach((b, i) => { if (b && S.JOINTS.includes(b.name)) joints.push(i); });
        }
        const nIn = joints.length ? THREE.normalLocal.toVar() : null;
        const out = super.setupPosition(builder);
        if (joints.length) new SqueezedNormalNode(o, nIn, S.TOL, joints).toStack();
        return out;
    }
}

function ggxMultiscatter({ lightDirection, f0, f90, roughness: rgh }) {
    const { float, normalView, positionViewDirection, BRDF_GGX, DFGLUT } = THREE;
    const single = BRDF_GGX({ lightDirection, f0, f90, roughness: rgh });
    const dotNL = normalView.dot(lightDirection).clamp();
    const dotNV = normalView.dot(positionViewDirection).clamp();
    const dfgV = DFGLUT({ roughness: rgh, dotNV });
    const dfgL = DFGLUT({ roughness: rgh, dotNV: dotNL });
    const fV = f0.mul(dfgV.x).add(f90.mul(dfgV.y)), fL = f0.mul(dfgL.x).add(f90.mul(dfgL.y));
    const emsV = float(1.0).sub(dfgV.x.add(dfgV.y)), emsL = float(1.0).sub(dfgL.x.add(dfgL.y));
    const favg = f0.add(f0.oneMinus().mul(0.047619));
    const fms = fV.mul(fL).mul(favg).div(float(1.0).sub(emsV.mul(emsL).mul(favg).mul(favg)).add(1e-6));
    return single.add(fms.mul(emsV.mul(emsL)));
}

class HumanLightingModel extends THREE.PhysicalLightingModel {
    direct({ lightDirection, lightColor, lightNode, reflectedLight }, builder) {
        if (this.clearcoat || this.iridescence || this.anisotropy) {
            super.direct({ lightDirection, lightColor, reflectedLight }, builder);
            return;
        }
        const { normalView, diffuseColor, metalness, specularColor, specularF90, roughness, BRDF_Lambert, mix, vec3, float } = THREE;

        const mD = this.mouthDirectFn ? this.mouthDirectFn(lightDirection) : null;
        if (mD) lightColor = lightColor.mul(mD);
        const irradiance = normalView.dot(lightDirection).clamp().mul(lightColor);

        const windowKey=this.enamel && lightNode?.light?.userData?.portraitWindow && mD;
        const pointIrr=windowKey?irradiance.mul(eyeLight.box.mul(eyeLight.window.x).oneMinus()):irradiance;
        reflectedLight.directSpecular.addAssign(pointIrr.mul(ggxMultiscatter({ lightDirection,
            f0: mix(specularColor, diffuseColor.rgb, metalness), f90: specularF90, roughness })));

        let dLight = lightColor;
        const SS = K.SHADOW_SCATTER;
        if (this.tissueScatter && SS && lightNode && lightNode.baseColorNode && lightNode.shadowNode) {
            const base = mD ? lightNode.baseColorNode.mul(mD) : lightNode.baseColorNode;
            const plain = lightColor;
            dLight = THREE.Fn((_, b2) => {
                const at = shadowLookup(lightNode, b2, SS.COARSE);
                if (!at) return plain;
                const { positionWorld, normalWorldGeometry, select } = THREE;
                const n = normalWorldGeometry;
                const sg = select(n.z.greaterThanEqual(0.0), float(1.0), float(-1.0));
                const a = float(-1.0).div(sg.add(n.z));
                const b = n.x.mul(n.y).mul(a);
                const T = vec3(float(1.0).add(sg.mul(n.x).mul(n.x).mul(a)), sg.mul(b), sg.negate().mul(n.x));
                const B = vec3(b, sg.add(n.y.mul(n.y).mul(a)), n.y.negate());
                const taps = (K.MOUTH.TISSUE_SCATTER && K.MOUTH.TISSUE_SCATTER.TAPS) || null;
                const ringMean = ([rMM, m0, phase0]) => {
                    const m = taps || m0, phase = taps ? phase0 * m0 / taps : phase0;
                    const r = rMM * 1e-3, lift = (rMM * rMM) / (2.0 * SS.CONCAVE_MM) * 1e-3;
                    let acc = null;
                    for (let j = 0; j < m; j++) {
                        const ang = phase + 2.0 * Math.PI * j / m;
                        const sj = at(positionWorld.add(T.mul(r * Math.cos(ang)).add(B.mul(r * Math.sin(ang))).add(n.mul(lift))));
                        acc = acc ? acc.add(sj) : sj;
                    }
                    return acc.mul(1.0 / m);
                };
                const s0 = vec3(lightNode.shadowNode).x;
                const s1 = ringMean(SS.RINGS[0]), s2 = ringMean(SS.RINGS[1]);
                const ch = (w) => s0.add(s1.sub(s0).mul(w[1])).add(s2.sub(s0).mul(w[2]));

                if (this.enamel) {
                    const filtered=ch([.14,.60,.26]);

                    const gate=lightNode?.light?.userData?.portraitWindow
                        ? eyeLight.box.mul(eyeLight.window.x) : float(0.);
                    const partiallyLit=filtered.oneMinus().clamp().pow(2.05).oneMinus();
                    return base.mul(mix(filtered,partiallyLit,gate));
                }
                return base.mul(vec3(ch(SS.W[0]), ch(SS.W[1]), ch(SS.W[2])));
            })();
        }

        if (this.enamel && lightNode?.light?.userData?.portraitWindow && mD) {
            const {vec2,vec4,positionViewDirection:V,smoothstep,fwidth}=THREE;
            const R=normalView.mul(normalView.dot(V).mul(2.)).sub(V).normalize();
            const L=lightDirection;
            const up=THREE.cameraViewMatrix.mul(vec4(0.,1.,0.,0.)).xyz;
            const axis=up.cross(L);
            const X=axis.div(axis.length().max(.0001)),Y=L.cross(X);
            const c=R.dot(L);
            const q=vec2(R.dot(X),R.dot(Y)).div(c.max(.001));
            const half=eyeLight.size.max(vec2(.025));
            const blur=roughness.pow2().mul(1.6).add(fwidth(q));
            const soft=half.mul(.12).add(blur);
            const block=smoothstep(half.negate().sub(soft),half.negate().add(soft),q)
                .sub(smoothstep(half.sub(soft),half.add(soft),q));
            const extent=half.mul(2.).max(blur.mul(1.7));
            const gate=smoothstep(.16,.65,c).mul(block.x).mul(block.y).div(extent.x.mul(extent.y));
            const fres=specularColor.add(vec3(specularF90).sub(specularColor).mul(normalView.dot(V).clamp().oneMinus().pow(5.)));
            let reflected=dLight;
            if (this.crownLight && lightNode.baseColorNode) {

                const f=this.crownLight.gate.mul(eyeLight.box).mul(eyeLight.window.x);
                const source=lightNode.baseColorNode;
                const part=this.mouthDirectFn(R);
                const pass=mix(part,this.crownLight.spread(R),float(.28));
                reflected=mix(dLight,source.mul(pass),f.mul(.77));

                const bright=q.div(half).sub(vec2(-.14,.06));
                const pane=bright.dot(bright).mul(-2.12).exp().mul(2.61).add(.45)
                    .mul(smoothstep(.32,1.,q.y.div(half.y)).mul(-.58).add(1.));
                const resolved=smoothstep(.05,.42,blur.x.max(blur.y)).oneMinus();
                const coat=f.mul(this.crownLight.wet);
                const mainTint=vec3(.88,.96,1.12);

                const spot=half.mul(vec2(.23,.38));
                const size=spot.pow2().add(blur.mul(.73).pow2()).sqrt();
                const st=q.sub(half.mul(vec2(-.14,.06))).div(size);
                const area=spot.x.mul(spot.y).div(size.x.mul(size.y));
                const peak=st.dot(st).negate().exp().mul(area).mul(eyeLight.gain.clamp(0.,2.65));
                const paneGain=pane.mul(.94).add(peak.mul(1.58));
                reflected=reflected.mul(mix(vec3(1.),mainTint.mul(paneGain),coat.mul(resolved)));

                const B=L.mul(.56).add(X.mul(.81)).sub(Y.mul(.17)).normalize();
                const tangent=up.cross(B);
                const BX=tangent.div(tangent.length().max(.0001)),BY=B.cross(BX);
                const bc=R.dot(B);
                const uvB=vec2(R.dot(BX),R.dot(BY)).div(bc.max(.001));
                const dims=vec2(.099,.092);
                const width=roughness.pow2().mul(1.38).add(fwidth(uvB).mul(.82)).add(.021);
                const visible=smoothstep(dims.negate().sub(width),dims.negate().add(width),uvB)
                    .sub(smoothstep(dims.sub(width),dims.add(width),uvB));
                const image=visible.x.mul(visible.y).mul(smoothstep(.15,.65,bc));
                const omega=half.x.mul(half.y).mul(4.).max(.32);

                const gain=eyeLight.gain.clamp(0.,2.65);
                const power=vec3(2.52,2.78,3.28).div(omega).mul(eyeLight.window.y).mul(gain);

                const bounce=source.mul(pass).mul(fres).mul(power).mul(image).mul(coat);
                reflectedLight.directSpecular.addAssign(bounce);

                const broad=this.crownLight.spread(lightDirection);
                const scattered=source.mul(broad).mul(vec3(1.,.947,.905));
                const returned=source.mul(this.crownLight.returnLight(lightDirection));
                const softKey=mix(dLight,scattered,f.mul(.38));

                const shade=mD.clamp().mul(.64).oneMinus();
                dLight=softKey.add(returned.mul(f.mul(.29).mul(shade)));
            }
            reflectedLight.directSpecular.addAssign(reflected.mul(fres).mul(gate).mul(eyeLight.box).mul(eyeLight.window.x));
        }

        const dIrr = this.wrapRGB ? normalView.dot(lightDirection).add(vec3(...this.wrapRGB))
            .div(vec3(...this.wrapRGB.map((w) => 1.0 + w))).clamp(0.0, 1.0).mul(dLight)
            : normalView.dot(lightDirection).clamp().mul(dLight);
        reflectedLight.directDiffuse.addAssign(dIrr.mul(BRDF_Lambert({
            diffuseColor: diffuseColor.rgb.mul(metalness.oneMinus()) })));
    }

    ambientOcclusion(builder) {
        const share=builder.material?.oralReturn;
        const fill=share?builder.context.reflectedLight.indirectDiffuse.mul(share).toVar():null;
        super.ambientOcclusion(builder);
        const sv = builder.material && builder.material.specVis;
        if (sv) builder.context.reflectedLight.indirectSpecular.mulAssign(sv);
        const near = builder.material?.enamelBounce;
        if (near) builder.context.reflectedLight.indirectDiffuse.mulAssign(near);
        if (fill) builder.context.reflectedLight.indirectDiffuse.addAssign(fill);
    }
}

class HumanPhysicalNodeMaterial extends THREE.MeshPhysicalNodeMaterial {
    static get type() { return 'HumanPhysicalNodeMaterial'; }
    setupLightingModel() {

        const lm = new HumanLightingModel(this.useClearcoat, false, this.useIridescence, this.useAnisotropy,
            this.useTransmission, this.useDispersion);
        lm.wrapRGB = this.wrapRGB || null;
        lm.mouthDirectFn = this.mouthDirectFn || null;
        lm.enamel = this.name === 'human_teeth';
        lm.crownLight = this.crownLight || null;
        lm.tissueScatter = !!this.tissueScatter;
        return lm;
    }
    setupSpecular() {
        super.setupSpecular();
        honourSpecularNodes(this);
    }
}

function microRelief(pmm, strength) {

    const { vec3, float, smoothstep, mx_worley_noise_vec2, mx_noise_float } = THREE;
    const wp = mx_worley_noise_vec2(pmm.div(K.PORE_CELL_MM), 0.85);
    const pore = smoothstep(0.30, 0.06, wp.x);
    const wl = mx_worley_noise_vec2(pmm.div(K.LINE_CELL_MM).add(vec3(17.0, 3.0, 11.0)), 0.9);
    const f0 = smoothstep(0.35, 0.0, wl.y.sub(wl.x));
    const brk = mx_noise_float(pmm.div(0.9)).mul(0.5).add(0.5).clamp(0.0, 1.0);
    const furrow = f0.mul(f0).mul(brk.mul(0.7).add(0.3));
    const grain = mx_noise_float(pmm.div(0.18)).mul(0.25);
    return pore.mul(-K.PORE_DEPTH_MM).add(furrow.mul(-K.LINE_DEPTH_MM)).add(grain.mul(0.006)).mul(strength);
}

let lateralTile;
function outerEyeRelief(){
    if(lateralTile)return lateralTile;
    const n=384, texels=new Uint8Array(n*n*4);

    const left=[
        [[-23,6,-8.1,-9.85,-8.2,-3.1,.90,.202],
         [-11.6,17.6,-7.3,-4.6,-2.44,-2.2,.55,.158],
         [1.7,19.8,-.2,1.32,3.13,5.32,.63,.141]],
        [[-18.5,3,-10.7,-11.4,-10.18,-6.28,.36,.089],
         [1.9,15.75,-3.5,-5.95,-6.11,-6.9,.41,.098],
         [7.3,19.1,-2.48,-3.4,-4.2,-3.5,.31,.112],
         [4.4,13.2,.97,3.35,5.78,6.9,.38,.105],
         [-23,-7,-10.24,-12.09,-13.11,-12.4,.42,.065],
         [-14.4,7.3,-12.63,-12.3,-9.87,-9.18,.35,.076],
         [-13.7,.76,-10.7,-8.12,-7.98,-5.23,.32,.066],
         [-23.5,-3.8,-7.55,-8.8,-7.67,-6.4,.40,.061],
         [.5,15.7,-3.13,-2.4,-.8,3.4,.39,.088],
         [-4.9,11.5,-6.2,-7.7,-9.1,-10.82,.36,.082],
         [6.9,18.4,-.44,.05,.51,1.88,.41,.084]]];
    const right=[
        [[-22.9,7.3,-8.4,-9.8,-7.75,-3.2,.88,.198],
         [-12.2,17.2,-6.7,-4.47,-2.81,-1.04,.58,.157],
         [2.6,17.1,.7,1.48,2.18,4.69,.62,.125]],
        [[-19.7,1.4,-10.17,-11.4,-9.62,-7.43,.38,.077],
         [1.2,14.6,-4.52,-5.23,-6.02,-7.22,.50,.092],
         [7.5,18.7,-3.04,-3.83,-4.06,-2.91,.42,.094],
         [3.8,12.8,.2,2.63,4.7,7.04,.4,.091],
         [-22.3,-8.8,-11.05,-12.6,-12.53,-11.1,.37,.061],
         [-18.4,5.8,-12.7,-12.6,-11.2,-8.52,.45,.075],
         [-10.8,2.45,-10.25,-8.48,-7.71,-6.8,.29,.073],
         [-21.7,-7.6,-8.83,-8.16,-9.54,-7.2,.39,.067],
         [-.3,14.3,-4.53,-2.47,-.52,1.63,.39,.091],
         [-2.1,14.3,-5.3,-7.8,-8.4,-11.8,.35,.081],
         [5.4,15.8,-1.67,-.74,.35,.49,.28,.081]]];
    [left[0],left[1],right[0],right[1]].forEach((rows,ch)=>{
        const h=new Float32Array(n*n);
        for(const [x0,x1,a,b,c,d,r,depth] of rows){
            const z=[a,a,b,c,d,d];
            for(let x=0;x<n;x++){
                const t=((x+.5)/8-24-x0)/(x1-x0);
                if(t<=0||t>=1)continue;
                const j=Math.floor(3*t),s=3*t-j;
                const y0=z[j+1]+.5*s*((z[j+2]-z[j])+s*((2*z[j]-5*z[j+1]+4*z[j+2]-z[j+3])+
                    s*(-z[j]+3*z[j+1]-3*z[j+2]+z[j+3])));
                const w=Math.sin(Math.PI*t),v=depth*w*w;
                const radius=r*(.68+.32*w);
                for(let y=Math.max(0,Math.floor((y0+24-6*r)*8));y<Math.min(n,(y0+24+6*r)*8);y++){
                    const curve=w*(.102*Math.sin(x*.069+2.68*a)+.058*Math.sin(x*.17+b));
                    const e=((y+.5)/8-24-y0-curve)/radius;

                    h[y*n+x]+=v*(.36*Math.exp(-.33*(e+1.72)**2)+.16*Math.exp(-.66*(e-1.56)**2)-Math.exp(-.83*e*e));
                }
            }
        }
        for(let i=0;i<h.length;i++)texels[i*4+ch]=Math.max(0,Math.min(255,128+Math.round(h[i]*490)));
    });
    const t=new THREE.DataTexture(texels,n,n,THREE.RGBAFormat,THREE.UnsignedByteType);
    t.name='outerEyeRelief';
    t.generateMipmaps=true;
    t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    lateralTile=t;
    return t;
}

function lateralRelief(m,p,L,lines,crow=lines.z){
    const {uniform,texture,vec2,smoothstep,mix}=THREE;
    const controls=m.userData.faceControls??={};
    function gather(side){
        const cheek=controls['cheekSquint'+side]??=uniform(0);
        const eye=controls['eyeSquint'+side]??=uniform(0);
        return smoothstep(.008,.18,cheek).mul(.54).add(smoothstep(.02,.34,eye).mul(.46));
    }
    const left=smoothstep(-1,1,p.x);
    const weight=mix(gather('Right'),gather('Left'),left);
    const dx=p.x.abs().sub(L.ex+15.35),dz=p.z.sub(L.ez+6.5);

    const turn=smoothstep(-9,2,dx);
    const u=mix(dx,dx.mul(.63).sub(dz.mul(.78)),turn);
    const y=p.y.sub(L.ey+.61);
    const across=dx.mul(.78).add(dz.mul(.63));
    const dist=mix(dz.sub(5),across,turn);
    const front=smoothstep(5,10,dist.abs()).oneMinus();
    const apron=smoothstep(-9,-5.6,y).oneMinus();
    const plane=front.mul(mix(apron,THREE.float(1),smoothstep(-12,1,dx)));
    const age=crow.clamp(0,1);
    const field=texture(outerEyeRelief(),vec2(u.add(24),y.add(24)).div(48));
    const mm=mix(field.ba,field.rg,left).mul(255).sub(128).div(490);
    const broad=mm.x.mul(age.mul(.74).add(.26));

    const mature=smoothstep(.46,.91,byAge(m,age,()=>lines.z.clamp(0,1)));
    const fine=mm.y.mul(age).mul(weight.mul(.55).add(.45));
    const pad=smoothstep(-11.6,-8.5,y).oneMinus();
    const q=vec2(u.add(24),y.add(24).add(pad.mul(2.87).add(.65))).div(48);
    const folds=texture(outerEyeRelief(),q);
    const branch=mix(folds.a,folds.g,left).mul(255).sub(128).div(490);
    const under=smoothstep(-12.,-8.5,y).oneMinus().mul(smoothstep(-23.,-17.,u));
    const edge=smoothstep(-4.,3.,u);
    const contact=weight.mul(.68).add(.32);
    const secondary=branch.mul(under).mul(.96).add(fine.mul(edge.mul(1.18).add(.75)));
    const worn=secondary.mul(mature).mul(contact);
    return broad.add(fine).mul(weight).add(worn).mul(plane).mul(.001);
}

let palmarTile;
function palmarChart(){
    if(palmarTile)return palmarTile;
    const W=1024,H=768,density=W/192;
    const data=new Uint8Array(W*H*4);

    function layout(ch,L,P,joints){
        const clamp=v=>Math.max(0,Math.min(1,v));
        const ease=v=>{const t=clamp(v);return t*t*(3-2*t);};
        function line(knots,width,depth){

            const last=knots.length-1;
            const point=(k,t)=>{
                const a=knots[Math.max(0,k-1)],b=knots[k];
                const c=knots[k+1],d=knots[Math.min(last,k+2)];
                return b.map((v,i)=>v+.5*t*((c[i]-a[i])+t*((2*a[i]-5*v+4*c[i]-d[i])+
                          t*(-a[i]+3*v-3*c[i]+d[i]))));
            };
            const R=width*3;
            let p=knots[0];
            for(let k=0;k<last;k++){
                const q=knots[k+1];
                const count=Math.max(4,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])));
                for(let j=0;j<count;j++){
                    const end=point(k,(j+1)/count);
                    const dx=end[0]-p[0],dz=end[1]-p[1];
                    const inv=1/Math.max(1e-8,dx*dx+dz*dz);
                    const x0=Math.max(0,Math.floor((Math.min(p[0],end[0])+8-R)*density));
                    const x1=Math.min(W,Math.ceil((Math.max(p[0],end[0])+8+R)*density));
                    const z0=Math.max(0,Math.floor((Math.min(p[1],end[1])+72-R)*density));
                    const z1=Math.min(H,Math.ceil((Math.max(p[1],end[1])+72+R)*density));
                    for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){
                        const u=(x+.5)/density-8-p[0],v=(z+.5)/density-72-p[1];
                        const t=clamp((u*dx+v*dz)*inv);
                        const progress=(k+(j+t)/count)/last;
                        const fade=ease(progress*4.2)*ease((1-progress)*3.8);
                        const r2=((u-t*dx)**2+(v-t*dz)**2)/(width*width);
                        const value=depth*fade*(.72*Math.exp(-r2)+.28*Math.exp(-.34*r2));
                        const i=4*(z*W+x)+ch;
                        const code=Math.min(255,Math.round(value*2040));
                        if(code>data[i]){
                            data[i]=code;
                            data[i+2]=Math.round((p[2]+t*(end[2]-p[2]))*255/32);
                        }
                    }
                    p=end;
                }
            }
        }

        const palm=rows=>rows.map(([a,c,y])=>[a*L,c*P,y]);
        const lift=ch?1.9:0;
        line(palm([[.70,.41,24.2+lift],[.675,.29,25.5+lift],[.61,.15,23.2+lift],
                   [.522,.005,19.5+lift],[.428,-.18,21.1+lift],[.357,-.29,23.3+lift]]),.69,.079);
        line(palm([[.591,-.443,22+lift],[.65,-.34,22.8+lift],[.693,-.25,21.7+lift],
                   [.793,-.077,22+lift],[.841,.071,24.6+lift],[.89,.16,24.8+lift]]),.68,.102);
        line(palm([[.69,-.255,21.7+lift],[.63,-.175,19.8+lift],
                   [.577,-.125,19.1+lift],[.54,-.051,19+lift]]),.40,.036);
        line(palm([[.54,.199,24+lift],[.43,.115,23+lift],[.32,.09,23+lift],
                   [.235,.107,24+lift]]),.59,.039);
        for(const [base,pip,dip,half] of joints){
            const length=Math.hypot(dip[0]-base[0],dip[1]-base[1]);
            const a=(dip[0]-base[0])/length,b=(dip[1]-base[1])/length;
            function flex(center,offset,span,bow,width,amount){
                const curve=[-1,-.48,0,.45,1].map(t=>{
                    const run=offset+bow*t*t,side=span*t;
                    return [center[0]+a*run-b*side,center[1]+b*run+a*side,center[2]];
                });
                line(curve,width,amount);
            }

            flex(base,0,half,.65,.70,.047);
            flex(pip,-.92,half*1.07,.56,.51,.081);
            flex(pip,1.01,half*.84,.30,.48,.045);
            flex(dip,0,half*.92,.36,.58,.074);
        }
    }

    layout(0,81.891,78.323,[
        [[91.53,26.85,21.3],[106.63,31.01,19.9],[129.21,37.23,18.2],7.6],
        [[92.98,-.81,20.8],[114.01,-2.35,13.8],[141.81,-4.39,9.3],8.1],
        [[85.98,-18.46,17.7],[104.30,-19.24,11.3],[129.20,-20.30,7.4],7.3],
        [[73.62,-38.54,18.3],[85.34,-43.31,15.6],[100.19,-49.36,13.6],6.3]
    ]);
    layout(1,88.564,88.167,[
        [[98.68,30.40,23.4],[115.11,35.33,22.3],[139.60,42.67,20.9],8.3],
        [[100.65,-.82,22.7],[123.70,-2.39,15.0],[153.33,-4.40,11.0],8.7],
        [[92.21,-21.07,19.8],[112.31,-21.99,12.3],[139.29,-23.23,8.4],7.9],
        [[78.06,-43.20,19.9],[90.64,-48.61,17.8],[106.54,-55.45,16.1],6.8]
    ]);

    function thumbFan(){
        const ease=x=>{const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t);};

        const strokes=[
            [-21.8,-3.1,-17.6,6.6,-10.0,12.6,.76,.21],
            [-19.6,-7.3,-14.8,6.2, -6.8,12.7,.59,.39],
            [-15.9,-5.6,-10.9,6.9,  1.5,13.2,.79,.25],
            [-12.1,-9.3, -7.6,5.6,  6.9,12.9,.66,.44],
            [ -7.4,-11.7,-1.9,5.5, 13.8,13.65,.56,1.00],
            [ -4.0,-6.6,  1.9,4.9, 13.2,12.35,.51,.55],
            [  2.8,-7.2,  5.9,2.0, 11.8, 8.0,.58,.19],
        ];
        const short=[
            [-20.7, .4,-17.9, 6.5,-12.2,10.1,.39,.48],
            [-16.8,1.8,-13.4, 7.7, -6.1,11.6,.34,.57],
            [-12.4,2.3, -8.7, 7.8, -2.5,11.5,.39,.43],
            [ -9.8,-8.7,-8.2,-1.0, -4.2, 5.4,.35,.54],
            [ -6.7,-3.0,-3.3, 5.8,  4.0,10.7,.31,.68],
            [ -2.6,-1.2,  .4, 4.2,  6.6, 8.8,.33,.40],
            [  1.3,-4.1, 4.1, 2.1, 10.6, 8.3,.38,.39],
        ];
        function curve([x0,y0,xm,ym,x1,y1,width,gain],channel){
            const cx=2*xm-.5*(x0+x1),cy=2*ym-.5*(y0+y1);
            let x=x0,y=y0;
            for(let k=1;k<=30;k++){
                const t=k/30,s=1-t;
                const a=s*s*x0+2*s*t*cx+t*t*x1,b=s*s*y0+2*s*t*cy+t*t*y1;
                const dx=a-x,dy=b-y,len=dx*dx+dy*dy;
                const pad=width*4.1;
                const loX=Math.floor((24+Math.min(x,a)-pad)*density);
                const hiX=Math.ceil((24+Math.max(x,a)+pad)*density);
                const loY=Math.floor((15+Math.min(y,b)-pad)*density);
                const hiY=Math.ceil((15+Math.max(y,b)+pad)*density);
                for(let iy=loY;iy<hiY;iy++)for(let ix=loX;ix<hiX;ix++){
                    const u=(ix+.5)/density-24-x,v=(iy+.5)/density-15-y;
                    const f=Math.max(0,Math.min(1,(u*dx+v*dy)/len));
                    const progress=(k-1+f)/30;
                    const depth=gain*ease(progress/.52)*ease((1-progress)/.30);
                    const w=width*(.91+.18*Math.sin(progress*Math.PI));
                    const r=((u-f*dx)**2+(v-f*dy)**2)/(w*w);
                    const i=4*(iy*W+ix);
                    data[i+channel]=Math.max(data[i+channel],Math.round(255*depth*(.68*Math.exp(-r)+.32*Math.exp(-.46*r))));
                    data[i+2]=Math.max(data[i+2],Math.round(255*depth*Math.exp(-.21*r)*(channel ? .46 : 1)));
                }
                x=a;y=b;
            }
        }
        for(const stroke of strokes)curve(stroke,0);
        for(const stroke of short)curve(stroke,1);
    }
    thumbFan();
    const tex=new THREE.DataTexture(data,W,H,THREE.RGBAFormat,THREE.UnsignedByteType);
    tex.name='palmarRelief';
    tex.generateMipmaps=true;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.magFilter=THREE.LinearFilter;
    tex.needsUpdate=true;
    palmarTile=tex;
    return tex;
}

function thumbRelief(p,fw,pack){
    const male=pack.uv==='9fd0462820303671';
    if(!male && pack.uv!=='fdded8248dd03519')return null;
    const {vec2,vec3,uniform,mix,smoothstep,texture}=THREE;
    const pose=uniform(new THREE.Vector4()).onObjectUpdate(({object},node)=>{
        const a=object.morphTargetInfluences,d=object.morphTargetDictionary;
        if(!a||!d)return node.value.set(0,0,0,0);
        return node.value.set(a[d.arms_thumbWeb_L]||0,a[d.arms_thumbWeb_R]||0,
                              a[d.arms_thumbPress_L]||0,a[d.arms_thumbPress_R]||0);
    });
    const left=smoothstep(-1,1,p.x);
    const travel=mix(pose.y,pose.x,left);
    const pressure=mix(pose.w,pose.z,left);
    const reach=travel.mul(.93).add(pressure.mul(.07));
    const hand=vec3(p.x.abs(),p.y,p.z);
    const r=male?hand.sub(vec3(749.142,1391.661,21.045)).div(1.08)
                :hand.sub(vec3(670.920,1274.865,24.377));
    const u=male?r.dot(vec3(1.14268,-.09378,.44441)).sub(34.02733)
                :r.dot(vec3(1.03957,-.13180,.38352)).sub(29.52537);
    const v=male?r.dot(vec3(.35368,-.93028,-.62143)).sub(9.25399)
                :r.dot(vec3(.29995,-.82340,-.57944)).sub(5.282);
    const h=male?r.dot(vec3(.33064,.60792,-.72188)).add(36.2722)
                :r.dot(vec3(.33940,.62089,-.70661)).add(34.8659);
    const surface=u.mul(male?-.34:-.286).add(v.mul(male ? .36 : .082)).sub(male?3.88:4.19)
        .add(u.mul(v).mul(male?-.00985:-.02067)).add(u.mul(u).mul(.0028)).add(v.mul(v).mul(.0412));
    const cap=smoothstep(2.8,5.8,h.sub(surface).abs()).oneMinus();
    const inside=smoothstep(21.6,23.8,u.abs()).oneMinus().mul(smoothstep(13.1,14.9,v.abs()).oneMinus());
    const fade=smoothstep(.245,.89,fw).oneMinus().mul(cap).mul(inside);
    const F=texture(palmarChart(),vec2(u.add(24).div(192),v.add(15).div(144)));
    const primary=F.r.mul(.113).mul(reach);
    const secondary=F.g.mul(.037).mul(travel.mul(.83).add(pressure.mul(.17)));
    const fold=primary.add(secondary);
    const lip=F.b.mul(.021).mul(reach);

    const heel=r.sub(vec3(18,-26.3,8)).div(vec3(14,6.2,5.5));
    const heelW=smoothstep(.32,1.12,heel.length()).oneMinus().mul(travel);
    return {height:fold.sub(lip).mul(fade),tone:fold.mul(fade),heel:heelW};
}
function palmDepthMM(p,fw,pack){

    const male=pack.uv==='9fd0462820303671';
    if(!male && pack.uv!=='fdded8248dd03519')return null;
    const {float,vec2,smoothstep,texture}=THREE;
    const x=p.x.abs().sub(male?749.142:670.920);
    const z=p.z.sub(male?21.045:24.377);
    const y=float(male?1391.661:1274.865).sub(p.y);
    const q=vec2(x.add(8).div(192),z.add(72).div(144));
    const field=texture(palmarChart(),q);
    const height=male?field.g:field.r;
    const distance=y.sub((male?field.a:field.b).mul(32)).abs();
    const palm=smoothstep(3.1,6.1,distance).oneMinus();
    const footprint=smoothstep(.38,1.35,fw).oneMinus();

    const outside=smoothstep(40,44,x).max(smoothstep(-36,-32,z));
    return height.mul(.125).mul(palm).mul(footprint).mul(outside);
}

const _flat = new WeakSet();
function flattenOnce(part, share) {
    const N = part?.geometry?.attributes?.normal; if (!N || !(share > 0) || _flat.has(N)) return; _flat.add(N);
    const v = new THREE.Vector3(), m = new THREE.Vector3(); for (let i = 0; i < N.count; i++) m.add(v.fromBufferAttribute(N, i)); m.normalize();
    for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i).multiplyScalar(1 - share).addScaledVector(m, share).normalize(); N.setXYZ(i, v.x, v.y, v.z); } N.needsUpdate = true;
}

function bumpFromHeight(hM, nBase = null, slope = null, at = null) {

    const { positionView, normalView, faceDirection } = THREE;
    const dHdx = slope ? slope.dot(at.dFdx()) : hM.dFdx(), dHdy = slope ? slope.dot(at.dFdy()) : hM.dFdy();
    const sx = positionView.dFdx(), sy = positionView.dFdy();
    const n = nBase || normalView;
    const r1 = sy.cross(n), r2 = n.cross(sx);
    const det = sx.dot(r1).mul(faceDirection);
    const grad = det.sign().mul(r1.mul(dHdx).add(r2.mul(dHdy)));
    return det.abs().mul(n).sub(grad).normalize();
}

let _noiseVol = null;
function noiseVolume(size = 64, seed = 90210) {
    if (_noiseVol) return _noiseVol;
    const n = size * size * size;
    const data = new Uint8Array(n * 4);
    let s = seed >>> 0;
    const rnd = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const sig = 1.4, kr = Math.ceil(sig * 3);
    const k = new Float32Array(2 * kr + 1);
    let ks = 0;
    for (let i = -kr; i <= kr; i++) { k[i + kr] = Math.exp(-0.5 * (i / sig) ** 2); ks += k[i + kr]; }
    for (let i = 0; i < k.length; i++) k[i] /= ks;
    const wrap = (i) => (i + size) % size;
    let a = new Float32Array(n), b = new Float32Array(n);
    const steps = [1, size, size * size];
    for (let ch = 0; ch < 4; ch++) {
        for (let i = 0; i < n; i++) a[i] = rnd() - 0.5;
        for (const st of steps) {
            for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
                const c = st === 1 ? x : st === size ? y : z;
                const base = x + y * size + z * size * size - c * st;
                let acc = 0;
                for (let j = -kr; j <= kr; j++) acc += a[base + wrap(c + j) * st] * k[j + kr];
                b[x + y * size + z * size * size] = acc;
            }
            [a, b] = [b, a];
        }
        let m = 0, v = 0;
        for (let i = 0; i < n; i++) m += a[i];
        m /= n;
        for (let i = 0; i < n; i++) v += (a[i] - m) ** 2;
        v = Math.sqrt(v / n);
        for (let i = 0; i < n; i++) {
            data[i * 4 + ch] = Math.max(0, Math.min(255, Math.round(255 * (0.5 + (a[i] - m) / v / 6.0))));
        }
    }
    const t = new THREE.Data3DTexture(data, size, size, size);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.wrapR = THREE.RepeatWrapping;
    t.generateMipmaps = false;
    t.colorSpace = THREE.NoColorSpace;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    _noiseVol = t;
    return t;
}

const ROTS = [[0.35, 0.78, 0.52, 0.9], [-0.61, 0.33, 0.72, 1.7], [0.48, -0.55, 0.68, 2.6], [0.71, 0.29, -0.64, 0.55]];
function rotated(p, i) {
    const m = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(ROTS[i][0], ROTS[i][1], ROTS[i][2]).normalize(), ROTS[i][3]));
    return THREE.mat3(m).mul(p);
}

export function seedShift(seed) {
    const s = Math.trunc(Number(seed)) || 0, k = Math.abs(s) <= 400 ? Number(seed) || 0 : 1 + ((Math.imul(s | 0, 0x9E3779B1) >>> 0) % 39900) / 100;
    return [k * 97.13, k * 53.71, k * 211.37];
}

function volNoise(pmm, seedOffset, layer, mmPerTexel, size = 64) {
    const { texture3D } = THREE;
    const q = rotated(pmm.add(seedOffset), layer).div(mmPerTexel * size);
    return texture3D(noiseVolume(size), q).sub(0.5).mul(6.0);
}

function spotLayer(pmm, seed, layer, cell, Rr, gate, fw, edge, edgeMM = 0.11) {
    const { vec3, float, smoothstep, mx_cell_noise_float, fract } = THREE;
    const q = rotated(pmm.add(seed), layer).div(cell);
    const c = q.floor(), f = q.sub(c);
    const h0 = mx_cell_noise_float(c);
    const h1 = mx_cell_noise_float(c.add(vec3(37.0, 17.0, 59.0)));
    const h2 = fract(h1.mul(113.37)), h3 = fract(h1.mul(271.91)), h4 = fract(h0.mul(419.73)), h5 = fract(h0.mul(733.17));

    const R = float(Rr[0]).mul(float(Rr[1] / Rr[0]).pow(h4));
    const m = R.div(cell);
    const centre = vec3(h1, h2, h3).mul(m.mul(2.0).oneMinus()).add(m);
    const d = f.sub(centre).length().mul(cell);

    const w = fw.max(edgeMM);
    const dd = d.add(edge.mul(R.mul(0.22).min(0.12)));
    const amp = R.div(fw.mul(1.2)).pow2().min(1.0);
    const g = smoothstep(h0, h0.add(0.012), gate);
    const mask = smoothstep(R.add(w), R.sub(w.mul(1.5)), dd).mul(amp).mul(g);
    return { mask, s: h5, R, d, g };
}

let _microTile = null;

export function poreTile(P, N, MM) {
    let s = P.SEED >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const n = N >> 1, px = MM / n, h = new Float32Array(n * n), a = new Float32Array(n * n), w = (i) => ((i % n) + n) % n, near = (d) => (d > MM / 2 ? d - MM : d < -MM / 2 ? d + MM : d);
    const each = (x, y, r, f) => { const m = Math.ceil(r / px), X = Math.round(x / px), Y = Math.round(y / px); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) f(w(Y + j) * n + w(X + i), (X + i + 0.5) * px - x, (Y + j + 0.5) * px - y); };

    const [high, long, wide] = P.SWELL, soft = (a, l, b) => { let q = a; for (const [r, d, o] of [[l, 1, n], [b, n, 1], [l, 1, n], [b, n, 1], [b, n, 1]]) { const m = Math.max(1, Math.round(r / px / 2)), z = new Float32Array(n * n), f = 1 / (2 * m + 1); for (let i = 0; i < n; i++) { let c = 0; for (let k = -m; k <= m; k++) c += q[i * o + w(k) * d]; for (let k = 0; k < n; k++) { z[i * o + k * d] = c * f; c += q[i * o + w(k + m + 1) * d] - q[i * o + w(k - m) * d]; } } q = z; } return q; };
    { const z = new Float32Array(n * n); for (let k = 0; k < z.length; k++) z[k] = rnd() - 0.5; const a1 = soft(z, long, wide), a2 = soft(a1, 2.2 * long, 2.2 * wide); let v = 0; for (let k = 0; k < z.length; k++) { h[k] = a1[k] - a2[k]; v += h[k] * h[k]; } v = high / Math.sqrt(v / z.length); for (let k = 0; k < z.length; k++) h[k] *= v; }

    const S = [], want = Math.round(MM * MM / (P.SPACE * P.SPACE * 0.866)); for (let k = 0; k < 40 * want && S.length < want; k++) { const x = rnd() * MM, y = rnd() * MM, r = P.R[0] + (P.R[1] - P.R[0]) * rnd() ** P.R[2]; if (S.every((q) => Math.hypot(near(q.x - x), near(q.y - y)) > P.LOOSE * P.SPACE * (0.75 + 0.5 * (r + q.r) / (P.R[0] + P.R[1])))) S.push({ x, y, r, e: 1 + P.LONG * rnd() }); }
    for (const { x, y, r, e } of S) each(x, y, 2 * r * Math.sqrt(e), (i, u, v) => { const q = (u * u / e + v * v * e) / (r * r); if (q > 4.5) return; h[i] -= P.DEEP * r * Math.exp(-q); a[i] = Math.max(a[i], Math.exp(-q / (P.CORE * P.CORE)) * (0.18 + 0.82 * r / P.R[1])); });
    const X = new Float32Array(N * N), Y = new Float32Array(N * N), D = new Float32Array(N * N), sx = new Float32Array(n * n), sy = new Float32Array(n * n); let mean = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x; sx[k] = (h[y * n + w(x + 1)] - h[y * n + w(x - 1)]) / (2 * px); sy[k] = (h[w(y + 1) * n + x] - h[w(y - 1) * n + x]) / (2 * px); mean += a[k]; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const x0 = w((x >> 1) - 1 + (x & 1)), y0 = w((y >> 1) - 1 + (y & 1)), f = x & 1 ? 0.25 : 0.75, g = y & 1 ? 0.25 : 0.75, x1 = w(x0 + 1), y1 = w(y0 + 1), i = [y0 * n + x0, y0 * n + x1, y1 * n + x0, y1 * n + x1], k = y * N + x, W = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g]; for (let c = 0; c < 4; c++) { X[k] += W[c] * sx[i[c]]; Y[k] += W[c] * sy[i[c]]; D[k] += W[c] * a[i[c]]; } }
    return { x: X, y: Y, a: D, mean: mean / (n * n), h, n };
}
export function microTileData(T) {
    const N = T.SIZE, C = Math.max(4, Math.round(T.TILE_MM / T.CELL_MM));
    let s = T.SEED >>> 0;
    const rnd = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const px = new Float32Array(C * C), py = new Float32Array(C * C);
    for (let i = 0; i < C * C; i++) { px[i] = 0.1 + 0.8 * rnd(); py[i] = 0.1 + 0.8 * rnd(); }
    const h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
        const fy = (y + 0.5) / N * C, cy = Math.floor(fy);
        for (let x = 0; x < N; x++) {
            const fx = (x + 0.5) / N * C, cx = Math.floor(fx);
            let d1 = 9, d2 = 9;
            for (let j = -1; j <= 1; j++) {
                const yy = (cy + j + C) % C;
                for (let i = -1; i <= 1; i++) {
                    const xx = (cx + i + C) % C, k = yy * C + xx;
                    const dx = cx + i + px[k] - fx, dy = cy + j + py[k] - fy;
                    const d = dx * dx + dy * dy;
                    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
                }
            }
            const e = Math.sqrt(d2) - Math.sqrt(d1);
            const g = Math.min(1, e / 0.30);
            h[y * N + x] = -(1 - g * g * (3 - 2 * g)) + 0.35 * (rnd() - 0.5);
        }
    }

    const tmp = new Float32Array(N * N);
    const w = (i) => (i + N) % N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
        tmp[y * N + x] = 0.25 * h[y * N + w(x - 1)] + 0.5 * h[y * N + x] + 0.25 * h[y * N + w(x + 1)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
        h[y * N + x] = 0.25 * tmp[w(y - 1) * N + x] + 0.5 * tmp[y * N + x] + 0.25 * tmp[w(y + 1) * N + x];
    const R = Math.max(1, Math.round(0.25 / (T.TILE_MM / N)));
    const box = (src, dst, horiz) => {
        for (let a = 0; a < N; a++) {
            let acc = 0;
            for (let t = -R; t <= R; t++) acc += horiz ? src[a * N + w(t)] : src[w(t) * N + a];
            for (let b = 0; b < N; b++) {
                if (horiz) dst[a * N + b] = acc / (2 * R + 1); else dst[b * N + a] = acc / (2 * R + 1);
                acc += horiz ? src[a * N + w(b + R + 1)] - src[a * N + w(b - R)] : src[w(b + R + 1) * N + a] - src[w(b - R) * N + a];
            }
        }
    };
    const lo = new Float32Array(N * N);
    box(h, tmp, true);
    box(tmp, lo, false);
    for (let i = 0; i < N * N; i++) h[i] -= lo[i];

    const gx = new Float32Array(N * N), gy = new Float32Array(N * N), mag = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const k = y * N + x;
        gx[k] = 0.5 * (h[y * N + w(x + 1)] - h[y * N + w(x - 1)]);
        gy[k] = 0.5 * (h[w(y + 1) * N + x] - h[w(y - 1) * N + x]);
        mag[k] = Math.hypot(gx[k], gy[k]);
    }
    let gmax = 1e-9;
    for (let k = 0; k < N * N; k++) if (mag[k] > gmax) gmax = mag[k];
    const hist = new Uint32Array(4096);
    for (let k = 0; k < N * N; k++) hist[Math.min(4095, Math.floor(mag[k] / gmax * 4095))]++;
    let acc = 0, bin = 0;
    for (; bin < 4096; bin++) { acc += hist[bin]; if (acc >= (N * N) >> 1) break; }
    const a = Math.tan(T.TILT_DEG * Math.PI / 180) / Math.max(1e-6, (bin + 0.5) / 4095 * gmax);
    const data = new Uint8Array(N * N * 4), PT = K.PORES ? poreTile(K.PORES.TILE, N, T.TILE_MM) : null, up = PT ? K.PORES.SLOPE / T.STRENGTH : 0;
    if (PT) K.PORES.mean = PT.mean;
    for (let k = 0; k < N * N; k++) {
        const nx = -a * gx[k] - (PT ? up * PT.x[k] : 0), ny = a * gy[k] + (PT ? up * PT.y[k] : 0), l = Math.hypot(nx, ny, 1.0);
        data[4 * k] = Math.round(255 * (0.5 + 0.5 * nx / l));
        data[4 * k + 1] = Math.round(255 * (0.5 + 0.5 * ny / l));
        data[4 * k + 2] = Math.round(255 * (0.5 + 0.5 / l));
        data[4 * k + 3] = PT ? Math.round(255 * PT.a[k]) : 255;
    }
    return data;
}
function microTile() {
    if (_microTile) return _microTile;
    const T = K.R5A.T7;
    const t = new THREE.DataTexture(microTileData(T), T.SIZE, T.SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = K.ANISOTROPY;
    t.colorSpace = THREE.NoColorSpace;
    t.flipY = false;
    t.needsUpdate = true;
    _microTile = t;
    return t;
}

function mmPerUV(geom) {
    if (!geom?.attributes?.position || !geom.attributes.uv) return null;
    if (geom.userData?.mmPerUV) return geom.userData.mmPerUV;
    const key = [rawOf(geom.attributes.position), fixed(rawOf(geom.attributes.uv)), fixed(rawOf(geom.index))], known = SCALES.get(key);
    if (known) { geom.userData = Object.assign(geom.userData || {}, { mmPerUV: known }); return known; }
    const P = geom.attributes.position, T = geom.attributes.uv, I = geom.index;
    const n = I ? I.count : P.count;
    let a3 = 0, a2 = 0;
    for (let k = 0; k + 2 < n; k += 3) {
        const i0 = I ? I.getX(k) : k, i1 = I ? I.getX(k + 1) : k + 1, i2 = I ? I.getX(k + 2) : k + 2;
        const ax = P.getX(i1) - P.getX(i0), ay = P.getY(i1) - P.getY(i0), az = P.getZ(i1) - P.getZ(i0);
        const bx = P.getX(i2) - P.getX(i0), by = P.getY(i2) - P.getY(i0), bz = P.getZ(i2) - P.getZ(i0);
        a3 += 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
        a2 += 0.5 * Math.abs((T.getX(i1) - T.getX(i0)) * (T.getY(i2) - T.getY(i0)) - (T.getX(i2) - T.getX(i0)) * (T.getY(i1) - T.getY(i0)));
    }
    if (!(a2 > 0) || !(a3 > 0)) return null;
    const r = Math.sqrt(a3 / a2) * 1000.0;
    key[0] = key[0].slice(); SCALES.set(key, r);
    geom.userData = Object.assign(geom.userData || {}, { mmPerUV: r });
    return r;
}

function iblSheen(dotNV, rough) {
    const { float } = THREE;
    const r = float(rough), r2 = r.mul(r), rInv = r.add(0.1).reciprocal();
    const a = float(-1.9362).add(r.mul(1.0678)).add(r2.mul(0.4573)).sub(rInv.mul(0.8469));
    const b = float(-0.6014).add(r.mul(0.5538)).sub(r2.mul(0.4670)).sub(rInv.mul(0.1255));
    return a.mul(dotNV).add(b).exp().clamp(0.0, 1.0);
}

function dataMaps(src) {

    for (const t of [src.normalMap, src.clearcoatNormalMap, src.emissiveMap, src.thicknessMap, src.aoMap,
        src.iridescenceThicknessMap]) {

        if (t && !(t.version > 0 && t.colorSpace === THREE.NoColorSpace && t.anisotropy === K.ANISOTROPY)) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = K.ANISOTROPY; t.needsUpdate = true; }
    }
}

const _skinMapSets = new Map();
export async function skinMapSet(gltf, key = null) {
    if (key && _skinMapSets.has(key)) return _skinMapSets.get(key);
    const parser = gltf.parser, man = parser.json.extras?.bestiary?.skin_maps;
    if (!man) throw new Error('[human_skin] the map set has no extras.bestiary.skin_maps');
    const tex = async (index) => {
        const img = parser.json.images?.[parser.json.textures?.[index]?.source];
        let t;
        if (typeof globalThis.loadImageTexture === 'function' && img && img.bufferView !== undefined) {
            const bv = await parser.getDependency('bufferView', img.bufferView);
            t = await globalThis.loadImageTexture(new Uint8Array(bv), { flipY: false, wrap: THREE.ClampToEdgeWrapping });
        } else {
            t = await parser.getDependency('texture', index);
            t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        }
        t.colorSpace = THREE.NoColorSpace;
        t.anisotropy = K.ANISOTROPY;
        t.needsUpdate = true;
        return t;
    };
    const out = { uv: man.uv, sets: {}, meta: man };
    for (const [set, slots] of Object.entries(man.sets || {})) {
        out.sets[set] = {};
        for (const [slot, index] of Object.entries(slots)) if (typeof index === 'number') out.sets[set][slot] = await tex(index);
    }
    if (key) _skinMapSets.set(key, out);
    return out;
}

export function setMakeup(U, mk, read) {
    const M = U.makeup;
    if (!M) return;
    if (mk && !M.map) {
        M.map = new THREE.DataTexture(read(), 1024, 512, THREE.RGBAFormat, THREE.UnsignedByteType);
        Object.assign(M.map, { name: 'eyeMakeup', minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
    }
    const put = (to, p, ...more) => { if (p) to[0].value.setRGB(...p.colour); to[1].value.set(p ? p.amount ?? 0 : 0, ...more.map((x) => (p ? x : 0)), ...[0, 0, 0].slice(more.length)); };
    put(M.shadow, mk?.shadow, mk?.shadow?.shimmer ?? 0);
    put(M.liner, mk?.liner, mk?.liner?.wing ?? 0, mk?.liner?.lower ?? 0);
    put(M.blush, mk?.blush);
    M.on = !!mk; M.worn = mk || null;
    for (const m of M.materials) if (m.madeUp !== M.on) { m.madeUp = M.on; m.needsUpdate = true; }
}
const byMakeup = (m, plain, made) => THREE.Fn(() => (m.madeUp ? made() : plain))();

function makeupAt(U, st, p, L) {
    const M = U.makeup, { map, origins } = { map: M.map, origins: U.lidChart.origins }, { vec2, vec4, float, texture, select, smoothstep, dFdx, dFdy } = THREE;
    const q = st.mul(4096.0), a = q.sub(vec2(...origins[0])), b = q.sub(vec2(...origins[1])), far = (v) => v.x.sub(256.0).abs().max(v.y.sub(256.0).abs());
    const da = far(a), db = far(b), right = db.lessThan(da), inside = smoothstep(250.0, 255.0, da.min(db)).oneMinus();
    const to = vec2(4.0, 8.0), t = texture(map, select(right, b.add(vec2(512.0, 0.0)), a).div(vec2(1024.0, 512.0))).grad(dFdx(st).mul(to), dFdy(st).mul(to)).mul(inside);

    const dx = p.x.abs().sub(L.ex + 8.0), dy = p.y.sub(L.ey - 33.0), u = dx.mul(0.82).add(dy.mul(0.57)), v = dy.mul(0.82).sub(dx.mul(0.57));
    const cheek = u.div(select(u.greaterThan(0.0), float(27.0), float(16.0))).pow2().add(v.div(12.5).pow2()).negate().exp().mul(smoothstep(L.ez - 62.0, L.ez - 34.0, p.z));
    return vec4(t.x.mul(M.shadow[1].x), t.y.max(t.z.mul(M.liner[1].y)).mul(M.liner[1].x), t.w.mul(M.liner[1].z).mul(M.liner[1].x), cheek.mul(M.blush[1].x)).toVar();
}
export function skinMapPack(bytes, key = null) {
    if (key && _skinMapSets.has(key)) return _skinMapSets.get(key);
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'SKM1') throw new Error('[human_skin] not a skin map pack (SKM1)');
    const jl = new DataView(u8.buffer, u8.byteOffset, 8).getUint32(4, true);
    const man = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl)));
    const base = 8 + jl;

    const FMT = { rg8: THREE.RGFormat, rgba8: THREE.RGBAFormat, r8: THREE.RedFormat, bc5: THREE.RED_GREEN_RGTC2_Format, bc7: THREE.RGBA_BPTC_Format };
    const tex = (rec) => {
        const mips = rec.mips.map((m) => ({ data: u8.subarray(base + m.offset, base + m.offset + m.length), width: m.width, height: m.height }));
        const t = /^bc/.test(rec.format) ? new THREE.CompressedTexture(mips, rec.width, rec.height, FMT[rec.format], THREE.UnsignedByteType)
            : new THREE.DataTexture(mips[0].data, rec.width, rec.height, FMT[rec.format], THREE.UnsignedByteType);
        t.mipmaps = mips;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        t.flipY = false;
        t.unpackAlignment = 1;
        t.colorSpace = THREE.NoColorSpace;
        t.anisotropy = K.ANISOTROPY;
        t.name = rec.name;
        t.needsUpdate = true;
        return t;
    };
    const NAMES = { N: 'N', WR: 'WRINKLE', PIG: 'PIGMENT', SURF: 'SURFACE', AUX: 'AUX', MACRO: 'MACRO' };
    const out = { uv: man.uv, sets: {}, meta: man, packed: 2 };
    for (const [set, slots] of Object.entries(man.sets || {})) {
        out.sets[set] = {};
        for (const [slot, index] of Object.entries(slots)) out.sets[set][NAMES[slot] || slot] = tex(man.textures[index]);
    }
    if (key) _skinMapSets.set(key, out);
    return out;
}

export function skinPackReplaces(json, pack) {
    const out = new Set(), keep = new Set();
    const every = (o, f) => {
        if (!o || typeof o !== 'object') return;
        for (const [k, v] of Object.entries(o)) {
            if (v && typeof v === 'object' && Number.isInteger(v.index) && /texture$/i.test(k)) f(v.index);
            else every(v, f);
        }
    };
    for (const m of json.materials || []) {
        const x = m.extras || {}, e = m.extensions || {};
        if (pack && pack.packed === 2 && x.uv_fingerprint === pack.uv && pack.sets[x.set]) {
            for (const t of [m.normalTexture, m.emissiveTexture, m.occlusionTexture, e.KHR_materials_volume?.thicknessTexture,
                e.KHR_materials_clearcoat?.clearcoatNormalTexture, e.KHR_materials_iridescence?.iridescenceThicknessTexture]) {
                if (t && Number.isInteger(t.index)) out.add(t.index);
            }
        } else every(m, (i) => keep.add(i));
    }
    for (const i of keep) out.delete(i);
    return out;
}

function skinRegions(set, L, p) {
    const { vec4, vec3, float, smoothstep, max } = THREE;
    const rise = (a, b, x) => smoothstep(a, b, x);
    const fall = (a, b, x) => float(1.0).sub(smoothstep(a, b, x));
    const ax = p.x.abs(), y = p.y, z = p.z;
    if (set === 'BODY') {
        const hands = rise(L.wr - 12.0, L.wr + 8.0, ax);
        const fore = rise(L.el - 10.0, L.el + 30.0, ax).mul(hands.oneMinus());
        const chest = rise(L.c0 - 30.0, L.c0 + 30.0, y).mul(fall(L.ny - 40.0, L.ny - 10.0, y)).mul(fall(L.sh - 40.0, L.sh - 5.0, ax))
            .mul(rise(L.zf + 10.0, L.zf + 45.0, z));
        const neckb = rise(L.ny - 45.0, L.ny - 15.0, y).mul(fall(60.0, 85.0, ax));
        const joints = max(fall(22.0, 42.0, ax.sub(L.el).abs()), fall(35.0, 60.0, y.sub(L.kn).abs()).mul(fall(150.0, 190.0, ax)));
        return { A: vec4(hands, fore, chest, neckb), B: vec4(joints, float(1.0), float(0.0), float(0.0)) };
    }
    const hy = y.sub(L.yb);
    const glab = fall(9.0, 16.0, ax).mul(rise(L.ey - 2.0, L.ey + 3.0, y)).mul(fall(L.yb + 13.0, L.yb + 21.0, y));
    const fore = rise(4.0, 11.0, hy).mul(fall(48.0, 60.0, hy)).mul(fall(54.0, 66.0, ax)).mul(rise(L.ez - 60.0, L.ez - 40.0, z))
        .mul(glab.oneMinus());
    const out = ax.sub(L.ex + 12.0);
    const ro = vec3(ax.sub(L.ex + 15.5), y.sub(L.ey - 0.5), z.sub(L.ez - 7.0)).length();
    const fan = fall(0.75, 1.15, y.sub(L.ey - 0.5).abs().div(out.mul(0.95).add(2.0).max(0.5)));
    const crow = rise(0.0, 4.0, out).mul(fall(15.0, 27.0, ro)).mul(fan);
    const lid = fall(0.8, 1.1, vec3(ax.sub(L.ex).div(17.0), y.sub(L.ey + 1.5).div(10.5), 0.0).length());
    const under = fall(0.8, 1.15, vec3(ax.sub(L.ex + 1.0).div(18.0), y.sub(L.ey - 12.5).div(7.5), 0.0).length());
    const eye = max(under, lid).mul(crow.oneMinus());
    const yj = ax.mul(0.4).add(L.lly - 42.0);
    const neck = fall(-5.0, 5.0, y.sub(yj));
    const perioral = fall(24.0, 31.0, ax).mul(fall(L.nyo - 7.0, L.nyo - 3.0, y)).mul(rise(L.lly - 20.0, L.lly - 14.0, y));
    const chin = fall(20.0, 27.0, ax).mul(fall(L.lly - 11.0, L.lly - 6.0, y)).mul(rise(L.lly - 44.0, L.lly - 38.0, y));
    const mouth = max(perioral, chin).mul(neck.oneMinus());
    const cheek = fall(L.ey - 12.0, L.ey + 2.0, y).mul(rise(L.ez - 100.0, L.ez - 85.0, z)).mul(mouth.oneMinus()).mul(crow.oneMinus())
        .mul(eye.oneMinus()).mul(neck.oneMinus());
    const halfw = float(L.ey).sub(y).div(L.ey - L.nyo).clamp(0.0, 1.25).mul(10.0).add(8.0);
    const nose = float(1.0).sub(smoothstep(halfw.sub(1.0), halfw.add(3.0), ax)).mul(rise(L.nyo - 8.0, L.nyo - 3.0, y))
        .mul(fall(L.ey + 2.0, L.ey + 8.0, y));
    const cmed = fall(38.0, 47.0, ax).mul(fall(L.ey - 20.0, L.ey - 14.0, y)).mul(rise(L.cy - 12.0, L.cy - 4.0, y))
        .mul(rise(L.ez - 45.0, L.ez - 30.0, z));
    const flush = nose.mul(0.8).add(cmed.mul(nose.oneMinus())).clamp(0.0, 1.0);

    const underSoft = fall(0.25, 1.3, vec3(ax.sub(L.ex + 1.0).div(18.0), y.sub(L.ey - 12.5).div(7.5), 0.0).length());
    return { A: vec4(fore, glab, crow, eye), B: vec4(cheek, mouth, neck, flush), underSoft };
}

function skinZones2(set, L, p, far = null) {
    const { vec2, float, smoothstep, max, mix } = THREE;
    const rise = (a, b, x) => smoothstep(a, b, x);
    const fall = (a, b, x) => float(1.0).sub(smoothstep(a, b, x));
    const ax = p.x.abs(), y = p.y, z = p.z, fx = far ? far.x.abs().toVar() : ax, fh = far ? far.y.toVar() : y;
    if (set !== 'HEAD') return null;
    const Y0 = 0.5 * (L.luy + L.lly);
    const front = rise(L.ez - 80.0, L.ez - 58.0, z);
    const rot = (cx, cy, deg, X = ax, Y = y) => {
        const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
        const du = X.sub(cx), dv = Y.sub(cy);
        return vec2(du.mul(c).add(dv.mul(s)), dv.mul(c).sub(du.mul(s)));
    };

    const ell = (q, a, b, core = 0.2) => {
        const r = vec2(q.x.div(a), q.y.div(b)).length().sub(core).max(0.0).div(1.0 - core);
        return r.mul(r).mul(-2.6).exp();
    };

    const cheek = max(ell(rot(L.ex + 10.0, L.ey - 40.0, 16.0, fx, fh), 26.0, 21.0, 0.1),
        ell(vec2(fx.sub(L.ex + 17.0), fh.sub(L.ey - 60.0)), 24.0, 25.0, 0.1).mul(0.6)).mul(front);

    const SF = K.SKIN2?.ZONE?.FLUSH?.SOFT;
    let blush = null;
    if (SF) {
        const q = rot(L.ex + 11.0, L.ey - 42.0, 16.0, fx, fh);
        const upperBell = ell(vec2(q.x, q.y.max(0.0).mul(SF.EYE).add(q.y.min(0.0))), SF.UPPER[0], SF.UPPER[1], 0.0);
        const lowerBell = ell(vec2(fx.sub(L.ex + 17.0), fh.sub(L.ey - 60.0)), SF.LOWER[0], SF.LOWER[1], 0.0).mul(SF.SHARE);
        blush = upperBell.oneMinus().mul(lowerBell.oneMinus()).oneMinus().mul(rise(L.ez - 84.0, L.ez - 50.0, z));
    }

    const eye = ell(vec2(ax.sub(L.ex), y.sub(L.ey)), 24.0, 16.0, 0.5).mul(rise(L.ez - 22.0, L.ez - 8.0, z));
    const innerEye = ell(vec2(ax.sub(L.ex - 14.0), y.sub(L.ey - 3.0)), 9.0, 9.0, 0.2).mul(rise(L.ez - 12.0, L.ez, z));

    const foldEnd = ell(rot(L.ex + 15.19, L.ey + .21, 27), 2.68, 2.08, .31)
        .mul(rise(L.ez+1.4,L.ez+4.25,z)).mul(fall(L.ez+7.14,L.ez+9.34,z));

    const beneath = ell(rot(L.ex+16.10,L.ey-1.19,-12),1.87,1.42,.38)
        .mul(rise(L.ez+1.8,L.ez+3.34,z)).mul(fall(L.ez+5.64,L.ez+7.36,z));
    const nearLash = ell(rot(L.ex+13.10,L.ey+2.02,-18),1.79,1.48,.33)
        .mul(rise(L.ez+6.4,L.ez+8.3,z)).mul(fall(L.ez+10.33,L.ez+12.21,z));
    const pocket = max(beneath.mul(.93),nearLash.mul(.87));
    const pocketLeft = rise(-1,1,p.x);
    const lowerLid = fall(L.ey - 1.0, L.ey + 2.5, y);
    const underJaw = fall(Y0 - 54.0, Y0 - 42.0, y).mul(rise(L.ez - 95.0, L.ez - 75.0, z));
    const tn = float(L.ey).sub(y).div(L.ey - L.nyo).clamp(0.0, 1.3);
    const halfw = tn.mul(11.0).add(7.0);
    const noseAll = fall(halfw.sub(2.0), halfw.add(4.0), ax).mul(rise(L.nyo - 9.0, L.nyo - 3.0, y)).mul(rise(L.ez - 12.0, L.ez + 2.0, z));
    const nose = noseAll.mul(smoothstep(0.30, 0.90, tn));
    const bridge = noseAll.mul(fall(0.45, 0.85, tn)).mul(rise(0.0, 0.2, tn));

    const chin = ell(vec2(ax, y.sub(Y0 - 31.0)), 23.0, 18.0, 0.15).mul(rise(L.ez - 40.0, L.ez - 24.0, z));

    const tired = fall(L.ey - 6.0, L.ey + 4.0, y).mul(rise(L.luy - 2.0, L.luy + 16.0, y)).mul(rise(L.ez - 62.0, L.ez - 40.0, z)).mul(noseAll.oneMinus());

    const ear = rise(66.0, 74.0, ax).mul(rise(L.ez - 124.0, L.ez - 110.0, z)).mul(fall(L.ez - 76.0, L.ez - 64.0, z))
        .mul(rise(L.ey - 52.0, L.ey - 42.0, y)).mul(fall(L.ey + 6.0, L.ey + 16.0, y));
    const fy = y.sub(L.yb);
    const forehead = rise(5.0, 16.0, fy).mul(fall(42.0, 62.0, fy)).mul(fall(34.0, 60.0, ax)).mul(rise(L.ez - 62.0, L.ez - 40.0, z));

    const MD = K.MOTTLE?.DEEP, overBrows = MD ? max(rise(6.0, 20.0, fy), fall(L.ez - 130.0, L.ez - 112.0, z).mul(rise(MD.SCALP.BACK - 12.0, MD.SCALP.BACK, fy))) : rise(6.0, 20.0, fy);
    const scalp = MD ? rise(MD.SCALP.FROM * L.ex, MD.SCALP.TO * L.ex, fy.sub(z.sub(L.ez).mul(MD.SCALP.LEAN)).add(float(L.ez - 70.0).sub(z).max(0.0))) : null;
    const foldSide = rise(15.0, 26.0, ax).mul(fall(Y0 + 4.0, Y0 + 22.0, y)).mul(rise(Y0 - 12.0, Y0 - 4.0, y)).mul(rise(L.ez - 62.0, L.ez - 40.0, z));
    const years = max(ell(vec2(fx.sub(L.ex + 35.0), fh.sub(L.ey - 18.0)), 29.0, 42.0, 0.1), ell(rot(L.ex + 11.0, L.ey - 31.0, 18.0, fx, fh), 30.0, 16.0, 0.1).mul(0.6)).mul(rise(L.ez - 104.0, L.ez - 78.0, z));

    const temple = rise(L.ex + 14.0, L.ex + 30.0, ax).mul(rise(L.ey - 16.0, L.ey - 2.0, y)).mul(fall(L.ey + 8.0, L.ey + 26.0, y))
        .mul(rise(L.ez - 78.0, L.ez - 54.0, z)).mul(fall(L.ez - 36.0, L.ez - 16.0, z));
    const lid = ell(vec2(ax.sub(L.ex), y.sub(L.ey + 6.0)), 19.0, 10.0, 0.35).mul(rise(L.ez - 20.0, L.ez - 8.0, z));

    const cheekTop = ell(rot(L.ex + 14.0, L.ey - 24.0, 18.0), 22.0, 10.0).mul(front);
    const centre = max(max(forehead.mul(fall(18.0, 40.0, ax)), bridge), cheekTop);
    const jawY = mix(float(Y0 - 40.0), float(L.ey - 48.0), smoothstep(20.0, 62.0, ax));
    const jawRim = fall(2.0, 12.0, y.sub(jawY).abs()).mul(rise(L.ez - 100.0, L.ez - 84.0, z)).mul(rise(18.0, 40.0, ax));
    const rim = max(max(temple, jawRim), rise(38.0, 60.0, fy).mul(front).mul(fall(64.0, 78.0, fy)));
    const perioral = ell(vec2(ax, y.sub(Y0 + 2.0)), 34.0, 24.0, 0.45).mul(rise(L.ez - 30.0, L.ez - 14.0, z));

    const yTop = mix(mix(float(L.nyo - 3.0), float(Y0 + 6.0), smoothstep(13.0, 30.0, ax)), float(L.ey - 30.0), smoothstep(34.0, 70.0, ax));

    const yLow = mix(float(Y0 - 66.0), float(L.ey - 60.0), smoothstep(L.ez - 45.0, L.ez - 95.0, z));

    const zBack = mix(float(L.ez - 94.0), float(L.ez - 70.0), smoothstep(L.ey - 60.0, L.ey - 46.0, y));
    const beard = fall(yTop.sub(9.0), yTop.add(3.0), y).mul(rise(yLow.sub(18.0), yLow.add(10.0), y)).mul(rise(zBack.sub(8.0), zBack.add(8.0), z))
        .mul(ear.oneMinus()).mul(rise(Y0 - 6.0, Y0 + 22.0, y).mul(rise(30.0, 44.0, ax)).mul(0.5).oneMinus());
    const upper = rise(Y0 - 1.0, Y0 + 1.5, y);

    const saddle = max(ell(vec2(ax, y.sub(L.ey - 22.0)), 46.0, 20.0, 0.25).mul(front), cheek.mul(0.8));

    const lipGrad = fall(0.8, mix(float(9.5), float(7.0), upper), y.sub(Y0).abs());
    return { cheek, blush, tired, nose, bridge, chin, ear, forehead, temple, lid, centre, rim, perioral, beard, upper, lipGrad, cheekTop, saddle, eye, innerEye, foldEnd, pocket, pocketLeft, lowerLid,
        underJaw, overBrows, scalp, foldSide, years, rimOf: (q) => max(max(temple, jawRim.mul(q)), rise(38.0, 60.0, fy).mul(front).mul(fall(64.0, 78.0, fy))) };
}

function piece(x, keys, vals) {
    const { float } = THREE;
    let v = float(vals[0]);
    for (let i = 0; i + 1 < keys.length; i++) v = v.add(x.sub(keys[i]).div(keys[i + 1] - keys[i]).clamp(0.0, 1.0).mul(vals[i + 1] - vals[i]));
    return v;
}

const pairs712={"fdded8248dd03519":{"x":2133,"y":1316,"w":81,"h":104,"hash":201858635,"data":"gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGAgICBgICAgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYB/gIGAf4CBgH+AgYB/gIGAf4CBgH+AgYCAgIGAgICBgICAgYCAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGAgICBgH+AgoB/gIOAf4CDgH6Ag4B+gIOAf4CDgH+AgoB/gIKAf4CCgH+AgoB/gIKAf4CBgH+AgYB/gIGAf4CBgICAgYCAgIGAgICBgICAgYCAgIGAgICBgICAgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGAgICCgH+AhIB+gIWAfYCGgH2BhoB9gYaAfYGFgH2BhYB+gYWAfoGEgH6AhIB+gISAfoCDgH6Ag4B+gIOAf4CDgH+AgoB/gIKAf4CCgH+AgoB/gIKAf4CCgH+AgYB/gIGAf4CBgH+AgYB/gIGAf4CBgICAgYCAgIGAgICBgICAgYCAgIGAgICBgICAgYCAgIGAgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGAf4CEgH6AhoB9gImAfIGKgHuBi4B7gYqAe4GKgHuBioB7gYmAfIGJgHyBiIB8gYiAfIGHgHyBh4B9gYaAfYGGgH2AhYB9gIWAfoCFgH6AhIB+gISAfoCEgH6AhIB+gIOAfoCDgH6Ag4B/gIOAf4CDgH+AgoB/gIKAf4CCgH+AgoB/gIKAf4CCgH+AgoB/gIKAf4CBgH+AgYB/gIGAf4CBgH+AgYCAgIGAgICBgICAgYCAgIGAgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIKAf3+FgH1/iYB8gI2AeoCPgHiBkIB4gZB/eIGQf3iBkH94gZB/eIGPf3iBj395gY5/eYGNf3mBjX96gYx/eoGLf3qBi4B7gYqAe4GKgHuBiYB8gYmAfIGIgHyBiIB8gYeAfICHgH2Ah4B9gIaAfYCGgH2AhoB9gIWAfYCFgH6AhYB+gISAfoCEgH6AhIB+gISAfoCEgH6Ag4B+gIOAf4CDgH+Ag4B/gIKAf4CCgH+AgoB/gIKAf4CBgH+AgYB/gIGAgICBgICAgYCAgIGAgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4KAf3+GgX1+i4F6f5GAd3+VgHWAl4B0gZiAdIGYf3SBmX90gpl/dIKYf3SCmH90gph/dIKXf3WCln91gpV/doKVf3aClH92gZN/d4GSf3eBkn93gZF/eIGQf3iBkH94gY+AeYGOgHmBjoB5gY2AeoGMgHqBjIB6gYuAe4GLgHuBioB7gYqAe4GJgHuBiYB8gYiAfIGIgHyBh4B8gYeAfYGGgH2BhoB9gYWAfYGFgH6BhIB+gYSAfoCDgH6Ag4B/gIKAf4CCgH+AgoB/gIGAf4CBgH+AgYCAgIGAgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4KBfn6GgXx9jIF4fZOBdH2ZgXF+nIBwf5+Ab4CggG+Bon9vgaN/boKjf26Co39ugqN/boKjf2+Co39vgqJ/b4Khf3CCoX9wgqB/cIKff3GCnn9xgp1/coKcf3KCnH9ygpt/c4Kaf3OCmX90gph/dIKXf3WBln91gZV/doGUf3aBk392gZN/d4GSf3eBkX93gZF/eIGQf3iBj395gY5/eYGNf3qBjH96gYt/e4GKf3uBiX98gYh/fIGHf32BhoB9gYWAfoGEgH6BhIB+gYOAfoGDgH+BgoB/gIKAf4CBgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoKBfnyGgnt7jIJ2epOCcXqagm17n4FrfaKBan6lgGl/qIBpgKt/aIGtf2iBrn9ogq9/aIKwf2iCsH9og7F/aIOxf2iDsH9og7B/aIOwf2mDr39pg65/aYOtf2qDrH9qg6t/a4Oqf2uDqX9sg6h/bIOnf22Dpn9tg6R/boOjf2+Con9vgqF/cIKgf3CCn39xgp5/cYKcf3KCm39zg5l/dIOXf3WDln91g5R/doOSf3eDkH94g45/eYKNf3qCi397gol/e4KIf3yCh399gYZ/fYGFf36BhH9+gYN/f4GCgH+BgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoGBf3uEg3x4iYR3do+EcXaWhGt3nINoeaGCZnqmgWR8qoFjfa6AYn6ygGF/tX9hgLh/YIG6f2CBvH9ggr5/YIK/f2CDwH9gg8B/YIPAfmCDwH5gg8B+YIPAfmCDv35hg79+YYO+fmGEvX5ihLx+YoS7fmOEun5khLh+ZYS2fmWEtX5mhLN+Z4OyfmeDsX5og69+aYSufmqErH5rhal+bIWmfm2FpH1uhqF9cIaefXGFnH1yhZl+dIWWfnWEk353hJB+eIOOfnmDjH56g4p/e4OIf3yCh399goV/fYKEf36Bgn9/gYGAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfYCCgHqChH52hYZ6c4qHdHGQh25yloZodJuFZHWhg2B3p4JdeayBW3qxgVl8toBYfbuAV36/f1d/w39WgMZ/VoDJf1aBy39Wgs1/VoLPflaC0H5Wg9F+VoPSflaD0n5XhNJ+V4TSfleE0n5XhNF+WIXQfliFz31Zhc19WoXLfVuFyn1chch+XIXHfl2Fxn5ehcV+XobDfV+HwH1gh718Yoi5fGSJtnxmibJ8Z4mve2mJq3xriaZ8bYiifG+Hnnxxh5p9c4aWfXWGk313hZB9eIWOfnmEi357hIl+fIOGfn2ChH9+goJ/f4GBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfYCCgXmAhYF0gImAcIOLfW2HjHdtjItxbpGKa3CXiGVxnYZfc6SFWnSqg1Z2sIJSeLaBT3m8gE16woBLfMd/Sn3Lf0p+0H9Jf9R/SYDXfkmA2n5Kgdx+SoLefkqC4H5Lg+J+S4TjfkuE431MheN9TYXjfU2G431Oh+F9T4fgfVCH331Rht59UYbdfVKG231Thtp9U4jZfFSJ1ntWi9N7V4zPelmNynpcjsZ5Xo7BeWCOvHljjbZ5ZY2xemiMq3pri6Z6bYqhe3CKnHtyiZh8dIiUfHaHkHx4h419eoWJfXuEhn59g4N/foKCf3+BgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfX+CgXl+hoNzfYqFbn2Ohmp+kYVpgJGBaYSQfGqJjnVrjo1ubZSLZm6biV9woYdYcaiFUnOvhEx1toJHdryBQ3jDgEB5yYA9es5/PHzTfzt92H46ftx+On/gfjuA4307geZ9PILpfTyD630+hOx9P4XtfECG7XxBh+18Q4jtfESI7HxGh+x8R4frfEiH63xIh+p8SYrpe0qM53pMjuR5TpDgeFCR23hSk9Z3VZPRd1iTy3Zbk8V3XpO/d2GSuHdkkbJ4Z5CreGuPpXlujqB5cI2benOMlnp1ipJ7d4mNfHqHiH18hIV+foOCf3+BgX+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfX+CgXl9hYRzeomIbXiOjGl3ko5neJSOZ3mUjGZ7lIlnfpOFZ4KSf2iGkHhpjI9wa5KNaGyZi19uoIlWb6eHTnGuhUdztYRAdLuCOnbCgTZ4x4Ayec1/L3vSfi18130rftt9Kn/ffCqB4nwqguV7K4Toey2F6novh+t6MYjsejOI7Xo1h+16N4fuezmH7ns6iO57PIvueT6O7XhAket3Q5TodkaW5HVJmN90TJnac1Ca1XNTms5zV5rIc1qZwXRemLp0Ype0dWaVrXZplKd2bZKhd3CRm3hyj5Z5dY2QeniKi3t7h4Z9fYSDfn+CgX9/gYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfX+BgXl8hIR0eIiHbnWMjGlykJFncZOUZnGUlmVxlZdlcpaXZHSWlWV2lpNleZWPZnyUiWaAk4NohJF7aYqPcmuQjWlslotgbp2JV3CjiE9yqYZGc6+EP3W1gjh3uoEyeb9/LHvEfih9yX0kf818IYHQeyCD1HkfhdZ4H4bYeB+G23gghtx4IYbeeSOG33kkh+F5JovidyiP4nUrk+JzL5fgcjOZ3nE4nNtvPZ7Xb0Kg025GoM5uS6DIb1Ggwm9Wn7xwW522cV+csHJkmqlzaJmjc2yXnXVvlZh2c5KSd3aOjHl5iYd7fIaDfX6DgX9/gYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfn6BgXp8g4N1d4aGb3OKimpujY9obJCTZmuSlmVqk5pkaZWdY2mWoGNpl6FjapeiY2yXomRtl6FkcJefZXKWm2Z1lJZneJORaXuSi2p/kIRshI58boiMdHCNimxykohkdJeGXHabhFN4oIJMe6WARH2pfj6ArXw4grB7MoS0eS2Et3kphLp5JoS8eSOEv3kghcF5HonEdh2PxnIdk8dwHpjIbiGbyGwkn8dqKaHFaS6jw2gzpcBoOqW9aECluWlHpbVqTaSwa1Siq2xaoaZuYJ+hb2WdnHBqmpdybpeSdHOSjHd3jId5e4iEfH2EgX5/gYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfn6BgXt8g4J2d4WFcXKIiG1ti4xqao2PaGeOk2dlkJZlY5GaZGGTnmNglKJjX5WmY1+WqWNflq1jX5evY2CXsWRhlrJlYpazZmSVsmhmlLFpaJOva2qSrWxtkalub4+lcHGNoXJ0i5x1d4mXd3mHknl8hYx8f4OFf4KBf4CGf3iBiX9xgYx+aoGPfmSBkX5egpR9WIaXeVKMm3VMkp1xR5egbUKboms/n6RoPKKlZjylpmQ9p6ZjP6ilY0KopGNFqKNkSaihZU6mn2ZUpZxnWaOZaV+hlWtkn5JtaZuOb2+VinN0j4Z3eYqDen2FgX1/goB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf3+BgXx8goJ4eISEdHOGh3BtiIptaYqNa2aLj2ljjJJoYI6VZl2PmGVakJxkWJGgZFaSpGNUk6hjU5OtY1KUsWRRlLVkUZS4ZVGUvGZRk79oUpPCaVOSxGtUkcZsVZDIblaPyXBXjslyWYzKdVuLyXdcicl6XofHfGGFxX5jhMN+ZYS/fmeEvH5pg7p/a4O2f22Ds4NvgK6Jcnupj3R3o5R3c5yYenCUnH1tjaCAaoajgmeBpYRle6eHZHaoiWNyqYpibqmLYmyojGNqp4xkaqaLZWykimZuoYlocJ6Ia3OYhm92kYR0eouCeH2GgXx/goB+gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf3+BgX19gYJ6eYODdnSFhnNvh4hwa4iLbmiJjW1kio9rYIuRaVyMlGhZjZdnVY2aZlKOnWZPj6BlTI+kZUqQp2VHkKtlRpCvZkSQs2dDkLZoQo+6aUGPvmpBjsFsQI7EbUCNx29BjMpxQYvMc0KKz3VDiNF4RIfSekaG03xHhdR8SYXVfEuF1n1NhdZ9ToXXfVCF14FSg9eGVH/WjFd81JFaedGVXXbNmWFzyJxlccOgaG+9omtst6Rva7Cmcmmpp3Vooqd4Z5unemaVpnxmj6V+Zoukf2eIoYBphZ6Ba4KZgW6BkoFzgIyBd4CGgHuAg4B+gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf3+AgH59gYF8eoKDeXaEhXZyhYd0boaJcmqHi3BniI1vY4mPbV+JkWxbipNrV4uWalOLmGlPjJtoS4ydaEiNoGhEjaNoQY2laD6NqGk8jatpOYyuajeMsGs2jLNsNIu1bjOKt28yiblxMom7czGIvXUxh753MobAeTKEwXszhMJ7NYTDezaExHs3hMV7OITGezmEx346gsiDPIDIiD99yI1Ce8iRRnnHlUp3xphOdcSbUnPBnldyvqBbcLqiYG+2o2RusaRpbaykbWynpHBsoqNzbJyidmyYoHlsk517bo6ZfXCKk350hox/eIOHgHyBg4B+gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf3+AgH5+gYF9fIKCe3iDhHl1hIZ3cYSHdW6FiXRrhopzZ4eMcWOHjnBfiJBvW4iSbleJlW1TiZdsT4qZbEuKm2tHip1rQ4qgaz+Koms8iqRsOIqmbDaKqG0ziapuMImrby6JrXAtiK5yK4evcyqGsHUphrF3KYWyeSmEsnopg7N6KYOzeiqDs3oqg7N6K4O0eiuDtH0sgrSBLYC0hTB+tIkzfLONNnqykTp4sZM/d7CWQ3aumUh0rJtNc6qdU3KnnlhxpZ9dcaKgYnCfoGZwnJ9rcJmfb3CVnXJxkpt2cY6XeXOKknx2hox+eYOHf3yBg4B+gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH9/gYF+fYGCfHqCg3t4g4R6dYOFeHKEh3dvhIh2bIWKdWmFi3Rlho1zYYaPcl2HkXFZh5NwVYiVcFGIl29NiJlvSYibb0WInW9BiJ9vPoihcDqIo3A3iKRxNIimcTKHp3Ivh6lzLYaqdSuGq3Yqhat3KYSseSiErHoog616KIOteieDrXong616J4OteieDrXwngq2AKICtgyp/rIYsfauKL3uqjDN6qI83eaeRO3illEB3o5ZFdqCXS3WemVB0m5pWc5mbW3OWm2BzlJtlc5KaanOPmW5zjZhydIqVdnaHkHp4hYt9eoKGf32Bg4B/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH9/gIB/foGBfnyBgn16goN8eIKEe3aDhXp0g4Z5cYOHeG6EiXdrhIp2aIWMdmWFjXVhhY90XoaRdFqGk3NWhpVzUoaXc06HmHNLh5pzR4ecc0SGnnNBhp90PYahdDuGonU4haN2NoWldjSFpncyhKZ4MISnei+DqHoug6h6LoOpei2DqXosg6l6LIOpeiuDqnwrgqp+K4GqgSx/qYQufqiGMH2niTN8pos3e6SNO3qijz95oJBEeJ6SSXeck053mZRTdpeVWHaUll11kpZidY+WZ3WNlWx2i5RwdoiRdXeGjnl5hIl8e4KFfn2BgoB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gIB/f4CBf32BgX58gYJ9e4GDfXmCg3x4goR7doKFe3SDhnpxg4d5b4OJeWyEinhphIt4ZoSNd2OEjndfhZB2XIWSdlmFk3ZWhZV2U4WWdk+FmHZMhZl2SoWbd0eEnHdEhJ14QoSeeECEn3k+g6B6PIOhezuDons6gqJ7OYKjeziCo3s3gqR7N4KkezaCpHw1gqV+NYGlgDWApYI2f6SEOH6jhTp9ooc9faGJQHyfikR7noxHepyNTHqajlB5mI9VeZWQWXiTkV54kZFjeI6RZ3iMkGx4ipBweIiOdHmGi3l7hIh8fIKFfn6Bgn9/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/f4CAf36AgX9+gYF+fYGCfnyBgn16gYN9eYGDfXiChHx2goV8dIKGe3KCh3twg4h6bYOJemuDinpog4x5ZoONeWODjnlhg495XoOReVuDknlZg5N5VoOUeVSDlnpSg5d6UIOYek6DmXtMg5l7S4KafEmCm3xIgpt8R4KcfEaCnHxFgp18RIKdfEOCnnxCgp5+QoGef0KAnoFCgJ6CQ3+eg0V+nYRHfpyGSX2bh0x9mohPfJiJUnyWilZ7lYtZe5OLXXqRjGF6j4xleo2MaXqLjG16iYxxeoeLdXuFiXl8hIZ8fYKEfn6Bgn9/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgH9/gIF/foCBf32BgX99gYJ+fIGCfnuBg355gYN9eIGEfXeChX11goV8c4KGfHKCh3xwgoh8boKJe2yCintqgot7aIKMe2aCjXtkgo57YoKPe2CCkHxegpB8XYKRfFuCknxagpN8WIKTfVeClH1WgZR9VYGVfVSBlX1TgZZ9UoKWfVKCl31RgZd+UIGXf1CBmIBQgJiBUICXglF/l4JSf5aDVH6WhFZ+lYVYfpOGW32Shl19kYdgfZCIY3yOiGZ8jYlpfIuJbHyKiXB8iIlzfIeIdnyFh3l9g4V8foKDfn+BgX9/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIB/f4CBf36AgX9+gIF/fYGBf32Bgn98gYJ+e4GCfnqBg355gYN+eIGEfneBhH12gYV9dIGGfXOBhn1xgYd9cIGIfW+CiX1tgol9bIKKfWqBi31pgYt9aIGMfWeBjH1lgY1+ZIGOfmOBjn5jgY5+YoGPfmGBj35ggZB+X4GQfl+BkH5egZF+XYGRf12BkYBdgJGAXYCRgV2AkYFef5GCX3+QgmB/kINif4+EY36OhGV+jYVnfoyFaX6LhWt9ioZufYmGcH2IhnN9h4Z1fYWGeH2EhXp+g4N9foKCf3+BgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgIB/gIF/f4CBf36AgX9+gIF/fYCBf32Bgn98gYJ/e4GCf3qBg356gYN+eYGEfniBhH53gYR+doGFfnWBhX50gYZ+c4GGfnKBh35xgYd+cIGIfm+BiH5vgYl+boGJf22BiX9sgYp/bIGKf2uBin5rgYt+aoGLfmmBi35pgYt/aIGMf2iAjH9ogIyAaICMgGiAjIFogIyBaYCLgWl/i4Jqf4uCa3+Kgmx/ioNuf4mDb3+Ig3F+h4RyfoeEdH6GhHZ+hYR4foSEen6Dg3x+goJ9f4GCf3+BgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CAgH+AgYB/gIGAfoCBf36AgX9+gIF/fYCBf32Agn98gIJ/fICCf3uAgn97gYN/eoGDf3mBg395gYR/eIGEf3eBhH93gYR/doGFf3aBhX91gIV/dYCGf3SAhn90gIZ/c4CGf3OAhn9ygId/coCHf3GBh39xgId/cYCIf3CAiIBwgIiAcICIgHCAiIBwgIiAcICIgXGAh4FxgIeBcn+HgXN/h4J0f4aCdH+GgnV/hYJ2f4WCeH+Egnl/hIJ6f4OCe3+Cgn1/goJ+f4GBf4CAgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgYB/gIGAf4CBgH6AgYB+gIF/foCBf32AgX99gIJ/fYCCf3yAgn98gIJ/e4CCf3uAgn97gIN/eoCDf3qAg396gIN/eYCDf3mAg395gIR/eICEf3iAhH94gIR/eICEf3eAhH93gIR/d4CFgHaAhYB2gIWAdoCFgHaAhYB2gIWAdoCFgHaAhYB3gIWBd4CEgXeAhIF4gISBeICEgXl/g4F6f4OBen+DgXt/goF8f4KBfX+CgX5/gYF/gIGBf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgIB/gIGAf4CBgH+AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH2AgYB9gIGAfYCCgH2AgoB8gIKAfICCgHyAgoB8gIKAfICCgHyAgoB7gIKAe4CCgHuAgoB7gIOAe4CDgHqAg4B6gIOAeoCDgHqAg4B6gIOAeoCDgHqAg4B6gIOAe4CDgHuAg4B7gIKAe4CCgXyAgoF8gIKBfICCgX2AgoF9gIGBfoCBgX+AgYF/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgYB/gIGAf4CBgH+AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB9gIGAfYCBgH2AgYB9gIGAfYCBgH2AgoB9gIKAfYCCgH2AgoB9gIKAfYCCgH2AgoB9gIKAfYCCgH2AgYB9gIGAfYCBgH2AgYB+gIGAfoCBgH6AgYB+gIGAf4CBgH+AgIB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgYB/gIGAf4CBgH+AgYB/gIGAf4CBgH+AgYB/gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH+AgYB/gIGAf4CBgH+AgYB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYCAgIGAgICBgICAgYB/gIGAf4CCgH+AgoB/gIKAf4CCgH+Ag4B/gIOAf4CDgH6AhIB+gISAfoCFgH6AhYB+gIWAfYCFgH2AhoB9gIaAfYCGgH2AhYB9gIWAfYCFgH6AhYB+gISAfoCEgH6Ag4B+gIOAf4CCgH+AgoB/gIGAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYCAgIGAgICBgH+AgYB/gIKAf4CCgH+AgoB/gIKAf4CDgH9/g4B/f4OAfn+EgH5/hIB+f4SAfn+EgH6AhYB+gIWAfoCFgH6AhYB9gIWAfYCFgH6AhYB+gIWAfoCFgH6BhIB+gYSAfoGDgH6Bg4B+gYOAf4GCgH+BgoB/gYGAf4GBgH+BgYCAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYCAgIGAgICBgH+AgoB/f4KAf3+CgH9/g4B/f4OAf3+DgH5/hIB+f4SAfn+FgH5/hYB9f4aAfX+GgH1/h4F9f4eAfH+IgHx/iIB8f4iAfICIgHyAiIB8gIiAfICIgHyAiIB8gYiAfIGHgHyBh4B9gYZ/fYGFf32BhX9+gYR/foGEf36Bg39/gYJ/f4GCf3+BgYB/gYGAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYCAgIGAgICBgH9/gYB/f4KAf3+CgH9/g4B/f4OAfn+EgX5/hYF+f4WBfX+GgX1/h4F9f4eBfH+IgXx+iYF8fomBe36KgXt+i4F7foyBen+MgXp/jYF6f42AeoCNgHqAjYB6gI2AeoGNgHqBjIB6gYx/eoGLf3uCin97gol/e4KIf3yCh398goZ/fYKFf32ChH9+goN/foKDf3+Cgn9/gYF/f4GBgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYCAgIGAgICBgIB/gYB/f4KAf3+CgH9/g4B/f4OBfn+EgX5+hYF+foaBfX6HgX1+iIF8fomBfH6KgXt+i4F7foyBen6NgXp+joF5fo+BeX2QgXh9kYF4fpKBd36SgXd/k4F3f5OAd4CTgHeAk4B3gZOAd4GSf3eCkn93gpF/eIKQf3iDjn95g41+eoOMfnqDin57g4l+fIOHfnyDhn59g4V/foODf36Cgn9/goJ/f4GBf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYCAf4GAf3+CgH9/goB/f4OBf3+EgX5+hYF+foaBfX6HgX19iIF8fYmBe32Lgnt9jIJ6fY6CeX2Pgnl9kIJ4fZKCd32Tgnd8lIJ2fJaCdXyXgnV8mIJ0fZmCdH2agXN+m4Fzf5uBc4CbgHOAm4BzgZp/c4KZf3SDmH90g5d+dYSVfnaEk353hZF+d4WPfniFjn15hYx9eoWKfnuFiH58hIZ+fYSFfn6Eg35+g4J/f4KBf3+BgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYCAf4GAgH+BgH9/goB/f4KBf3+DgX9+hIF+foWBfn6GgX19h4F8fYmCfHyLgnt8jIJ6e46CeXuQgnh7koJ3e5SCdnuWgnV7mIJ0e5qCc3ubgnN7nYJye56CcXuggnB7oYJwfKOCb32jgm9+pIFuf6SBboCjgG+Bo39vgqJ/b4OgfnCEn35xhZ19coabfXOHmH10h5Z9dYeTfHeHkXx4h458eYeMfHqHin17hoh9fIaGfX2FhH5+hIJ+f4OBfn+CgX+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgIB/gYCAf4GAf3+CgX9+g4F/foSBfn6FgX59hoF9fYiCfHyJgnt7i4J6e42DeXqQg3h6koN3eZWDdnmXhHV5moRzeZyEcnmfg3F5oYNweqODb3mkg255poNteaiDbXmpg2x6q4Nre6yDanytgmp+rYFqf6yAaoGsgGuCqn9rhKl+bIWnfW2HpX1uiKJ8b4mffHGJnXtyipp7c4qXe3WKlHt2ipF7eIqOe3mJi3t7iYl8fIiGfH2HhH1+hoN9f4SCfn+DgX+AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+BgIB/gYF/foKBf36DgX99hIF+fYaCfXyHgnx7iYJ8e4uDenqOg3l5kIN4eJOEd3eWhHV3mYV0dp2FcnaghXB2o4VvdqaFbneohWx3qoRreKyEaniuhGp4r4RpeLGEaHiyhGd4s4RnerSDZny0gmZ+tIFmgLOAZ4Kyf2iEsH5ohq59aYirfGuJqXtsi6Z7bYyiem+Nn3pxjZx6co6ZeXSOlXl2jZJ5d42PenmMjHp6i4l6e4qHe32JhXx+h4N9f4WCfX+DgX6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4GAgH+BgX9+goF/fYOBfn2Fgn58hoJ9e4iCfHqKg3t5jYN6eJCEeHeThHd2loV1dZqFc3SdhnJzoYZwc6WGbnOoh2xzrIZrc6+GaXSxhmh2s4VndrSFZna2hWZ2t4Vld7iFZXe5hGR4uYRkermDZH25gmR/uIBkgrd/ZYS1fmaHsn1nibB8aIute2mNqXprjqZ5bI+jeW6Qn3hwkZx4cZGYeHORlXh1kZJ4d5COeHiPjHl6jol5e4yHenyLhXt+iYN8f4aBfX+EgX6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gYCAfoGBf36CgX99g4F+fIWCfnuGgn16iYN8eYuEe3eOhHl2kYV4dZWGdnOZhnRynYdycaGHcHCliG5vqYhsb6yIam+wiGhws4hncbaHZXK4h2R0uYZkdbqFY3W6hWN2u4VidruFYne7hWJ3u4RherqDYX65gWGBt4BihLV+YoezfWOKsHxkjK16ZY6peWaQpnhnkqN3aZOfd2qUnHZslJl2bpWVdnCUknZylI92dZONdneSind4kIh4eo6GeXyMhHp9ioJ7foeBfH+EgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gYGAfoKBf32Dgn97hIJ+eoaDfXmJhHx3i4R6do+FeXSShndylod1cZqHc2+eiHFuoolvbaaJbWyrimtsroppbLKKZ2y1imVtt4lkb7mJYnG6iGF0u4ZhdbqGYHa6hl92uYZed7iFXXe3hVx4toVbfLWDWoCzglmDsIBZh65+WIqrfFmNqHtZj6V5WpKheFuUnnddlZt1X5aYdGGXlXRkl5NzZ5eQc2qXjnNtlotzcJWJdHOUh3V1koZ2eJCEd3qOg3h8i4J6foiBe3+FgH2AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgYB+gYF/fIKCf3uEgn56hoN9eIiEfHaLhXt0joZ5cpKHd3CWiHVumolzbZ6KcWuiim9qpottaaqMamiujGhosYxmabOMZGq1jGFst4tfbreKXXG3iVt1todZdrWHWHezh1Z3sYdTeK+HUXmth096q4dNfqmFS4KmgkqGo4BKiqF+So2ee0yQm3lOk5h3UZWVdVSWk3RYmJByW5mOcV+ZjHBjmopwZ5mJcGqZh3BtmIZwcJeFcXOVhHJ2k4NzeJGCdXqPgXZ8jIF4fomAen+FgH2AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB9gYJ/e4OCf3mFg353h4R9dYqFe3ONhnpxkIh4bpSJdmyYinRqnItxaaCMb2ekjWxmp45pZaqOZmWtj2Nmr49gZ7CPXWmxjllrsI5Wb7CNUnOui093rIpMeKmJSnmmiUh6o4lHe6CJR3udiEd9modIgZeES4WVgU6Jkn5TjY97WJCNeF2TinVjlYhzaJeGcW2YhG9ymoNudpqCbnmbgW17m4BtfZqAbX6agG5+mX9uf5d/b3+Wf3B/lH9ygJGAdICPgHWAjIB3gImAeoCFgHyAgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6BgYB7goJ/eYODfneFhH11iIZ8couHenCOiHltkYp2a5WLdGmYjHFnnI5uZZ+Pa2SikGhjpJFkY6aSX2Snkltlp5NXZ6eTUmqmkk5tpJFLcaKQSnWfjUl6m4pKe5iJTXyUiFJ9kYdXfo2FXn+JhGaAhoJvhIJ+eIl/eoCMfHeIkHl0j5J2cZSVdHCZl3JunJhxbp6ZcG2emnBtnptwbZ2bcW2bmnJumZp0bpaZdW+TmHdwkJZ4cY6VenKLk3tziJF8dYaOfXaEi354g4h/eoGFgH2AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH2BgoB6goN/eIOEfnWGhn1yiId7b4uJeWyOi3dqkYx0Z5SOcWWWkG5kmZFqY5uTZmKclGFinZVdY52WWWScllVmm5ZTaZmVU2yWk1Rwk5FXdI+NXHmMiWR+h4Rtf4OCd4B+gIKBeX6OgnN8mINueqKEaXmriWR1soxhc7ePXnG5klxwupRbb7qWW2+4l1tvtphbb7OZXW+vmV9wq5lhcKeZY3GjmGZxn5hpcpuXbHOXlW9zlJRydJCSdXWNkXd2io96d4eNfHmFin16g4d/fIKEgH6BgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgHyBgoB5goR/doOFfnOFh3xviIl6bIqLeGqMjXVnjo9xZZCRbmOSk2pik5VmYpOXY2KTmGBjkphfZJCYYGaOlmJpi5RnbIeRbnCDjXh0fYiDeXeDjn9xfpqEa3mlhWV3roZfdraHWnW7h1V1v4dRdcGJTXXCjEpzwY9Ic7+RR3K8k0dyuZRIcrWVSXOxlktzrZZOc6mWUXSlllR0opZYdJ6VW3WblV91mJRjdpWTZ3aSkmt3j5Fvd4yPcniKjnZ5h4x4eoaKe3uEiH18goZ+fYGDf36AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCBgHuBg4B3goV/dIOHfXGFiXtthox5aoiOdmiJkHNmipNxZIuVbmOLlm1iipdsY4mXbWOHl3BlhZV1Z4GTfGp8j4ZtdouQcm+GnHZngqd7YH2xgFp5uIVUdb6JT3PAikpzwYpGc8CLQ3S+i0B1vIo+drmLPHe2jjt2s487drCRPHatkj12qpJAdqeTQnalk0Z2opJJd5+STXecklF3mpFWd5eRWneVkF54ko9ieJCPZ3mOjmt5i41veomMcnqHinV7hol4e4SIe3yDhn19goR+foGCgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCBgHqAg392gYZ+c4KJfW+Di3tshI55aYWQeGeFknZmhZR2ZISVd2SClXpkgJR/ZXyThWd3kI1qcY2WbWuJn3Fkhah1XYGweVV+t31Pe7uCSXi9hkR2vYpAdbyNPXS5jTt1to05drONOHewjDd4rYw3eauMN3mpjTh5p445eaaPPHikjz54oo9CeKCPRXmej0l5nI5NeZqOUXmXjVV5lY1aepONXnqRjGJ6j4tmeo2KaXuLim17iYlxfIiIdHyGh3d8hYd5fYOGe32ChX1+gYN/foGCgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCBgHqAhH91gYd/coGKfm+BjX1sgY99aYGRfWiAkn9nfpKCZ3uRh2d3kI1pcY6Ua2uLnG1liKNxXoWpdFiCr3hRf7J7S320f0V7tYNAerSGPHmziTl4sYw4d66ON3esjjd4qY04eaeMOXmmjDp6pIs7eqOLPXuiiz96oYxBep+MRHqejEd6nItLepqLTnuYi1J7l4pWe5WKWnuTiV57kYlhfI+JZHyOiGh8jIhrfIqHbn2JhnF9h4Z0fYaFdn2FhXl+hIR7foOEfH6Cg35/gYJ/f4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCCgHmAhYB1gIiAcoCKgG9/jIFsfo6Da3yOhmp5jopqdY2Oa3CMlGxriplvZYefcV6Fo3RYg6d3UoGpekx/qn1HfquBQ32qhD98qYY8e6iJO3qnizp6pow7eaSNPHmjjD56oYxAeqCLQ3ueikV7nYlHfJyJSXybiUx8molOfJiJUXyXiFR8lYhXfJSIW3ySh159kYdhfY+GZH2Ohmd9jIZpfYuFbH2KhW9+iYVxfoeEc36GhHV+hYR3foSDeX6Dg3t/g4N8f4KCfX+Bgn9/gYF/f4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCCgHmAhYB1f4eBcn6JgnB8ioVveouIbnaLi25yio9vbomTcGiHl3JjhZp0XYSdd1iDn3pTgaB8ToChf0p/oYFHfqGERH2hhkN9oIhCfKCJQ3ufikR7notGe52LSHucikt7molOfJmIUXyXh1N8lodWfZWGWH2Uhlp9k4ZdfZGGX32QhWJ9j4VkfY6FZ36NhGl+i4RrfoqEbX6JhG9+iINxfoeDc36Gg3V/hoN2f4WCeH+Egnl/g4J6f4OCfH+Cgn1/goJ+f4GBfn+BgX9/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCCgHp/hIF2foaCdHyHhHN6iIZyd4iJcnOHjHJuho90aoWSdWWElHdgg5Z5XIKXe1iBmH5UgJmAUYCZgk9/moNOfpqFTX2ahk19mYdOfZmIT3yYiFF8l4hUfJaIV3yUh1p8k4dcfZKGX32QhWF9j4Rjfo6EZX6NhGd+jIRpfouEa36Kg21+iYNuf4mDcH+Ig3J/h4Jzf4aCdX+GgnZ/hYJ3f4SCeH+Egnl/g4F6f4OBe3+CgXx/goF9f4KBfYCBgX6AgYF/gIGBf4CAgX+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCBgHt/g4F4fYWCdnuFhHV4hoZ1dYWIdnGFindthIx4aoSOeWaDj3tigpF9X4GSflyAk4BagJOCWX+Ug1h/lIRYfpSFWX6ThVp9k4ZcfZKGXX2Rhl99kIZifY+GZH2OhWd+jIRpfouEa36Kg21+iYNuf4mDcH+IgnF/h4Jyf4eCdH+GgnV/hYJ2f4WBd3+EgXh/hIF5f4OBen+DgXqAg4F7gIKBfICCgXyAgoF9gIKBfYCBgX6AgYF+gIGAf4CBgH+AgYB/gICAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAfoCBgHx/goF6fYOCeXuEg3h4hIV4dYSGeXKDiHpvg4l7bIKLfGmCjH5ngY1/ZYCNgGSAjoFjf46CY3+Og2N/joNkfo6EZX6NhGZ+jYRofoyEan6LhGt+ioRtfomDb36Ig3F/h4Nyf4eCdH+GgnV/hYJ2f4WBd3+EgXh/hIF5f4SBeX+DgXqAg4F7gIOBe4CCgXyAgoF8gIKBfYCCgH2AgYB9gIGAfoCBgH6AgYB+gIGAf4CBgH+AgYB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH1/goF7fYKCe3uDg3t5g4R7d4KFfHSChn1ygod+cIGIfm+BiX9tgImAbICKgWyAioFsf4qCbH+Kgm1/iYJuf4mDb3+Ig3B/iINxf4eCc3+HgnR/hoJ1f4WCd3+Fgnh/hIF5f4SBen+DgXqAg4F7gIKBe4CCgXyAgoF8gIKBfYCCgH2AgYB9gIGAfoCBgH6AgYB+gIGAf4CBgH+AgYB/gIGAf4CAgH+AgIB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH5/gYF9foKBfXyCgn16goN9eYGEfneBhH52gYV/dIGGgHSAhoBzgIaBc4CHgXOAhoFzf4aBdH+GgnR/hoJ1f4WCdn+Fgnd/hIF4f4SBeX+EgXp/g4F6f4OBe4CCgXyAgoF8gIKBfYCCgH2AgYB+gIGAfoCBgH6AgYB+gIGAf4CBgH+AgYB/gIGAf4CAgH+AgIB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH9/gYB+foGBfn2BgX58gYJ+e4GDf3qBg395gIOAeICEgHiAhIB4gISBeICEgXiAhIF5gISBeYCDgXqAg4F6gIOBe4CDgXuAgoF8gIKBfICCgX2AgoF9gIGAfoCBgH6AgYB+gIGAf4CBgH+AgYB/gIGAf4CAgH+AgIB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH9/gIB/f4GBf36BgX99gIF/fYCCf3yAgoB8gIKAfICCgHuAgoB7gIKAfICCgHyAgoB8gIKAfICCgH2AgoB9gIGAfYCBgH6AgYB+gIGAfoCBgH+AgYB/gIGAf4CAgH+AgIB/gICAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/f4CAf3+AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH6AgYB+gIGAfoCBgH+AgYB/gIGAf4CBgH+AgIB/gICAf4CAgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgYB/gIGAf4CBgH+AgYB/gIGAf4CAgH+AgIB/gICAf4CAgH+AgIB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA"},"9fd0462820303671":{"x":2288,"y":1441,"w":112,"h":82,"hash":4078716528,"data":"gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYCAgIGAgICBgICAgYB/gIGAf4CBgH+AgYB/gIGAf4CBgH+AgYB/gIGAf4CBgH+AgYCAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+BgIB/gYCAf4GAf3+CgH9/goB/f4OAf3+DgH5/hIB+f4SBfoCEgX6AhIB9gISAfYGEf32Bg39+gYN/f4GCgH+BgYB/gYGAgICBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+BgIB/gYF/foKBf36DgX9+g4F+foSBfn2FgX1+hoF9foeBfH+IgXx/iYJ7gImCeoGIgHqBiH57god+fIKFfn2ChH9+goN/f4KCf3+BgX9/gYGAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+BgYB+gYF/foKBf32Dgn98hIJ+e4WCfXuHgn17iIN8e4qDe3yMg3p9jYN5fo6EeH+Og3aBjoB2g418d4SLe3mFiXx7hYd9fISFfn2EhH5+g4J/f4KBf3+BgX+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYCAgIGAgICBgH+AgoB/gIKAf4CDgH6Ag4B+gIOAfoCDgH6Ag4B/gIKAf4CCgH+AgoB/gIGAf4CBgH+AgYCAgIGAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB+gYGAfYGBf3yCgn97g4J+eoWDfnmHhH14iYR8d4yEeneOhHl4kYR4epOGdnyUh3R/lIZygpSAcoWTeXOIkHd2iY54eYmKe3uIiHx8h4V9fYWDfX6Egn5/goF/f4KBf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBgICAgYB/f4KAf3+DgH9/g4F+f4SBfn+FgX1/hoF8gIaAe4CGf3yAhn99gYaAfYGFgH6BhIB+gYOAfoGDgH+BgoB/gYGAf4CBgICAgYCAgICAgICAgICAgICAf4CAgH+AgIB+gYGAfoGBgHyCgn97goN/eYSDfneGhH11iIV8dIuGe3OOhnlzkYd3dJSHdneXiHR6mYtxfpqKboKagG2HmHVwjJVydI6SdHeOjnd5jYp5e4uHe32IhHx+hoJ9f4SBfn+CgX+AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+BgIB/gYB/f4KBf36DgX9+hIF+foaBfX6Hgnx+iIJ7f4mBeYCKgHmAin56gYl/e4GIf3yCh398goZ/fYKFf36ChH9+goN/f4GCf3+BgYB/gYGAgICBgICAgICAgICAgH+AgIB/gIGAfoGBgH2BgYB7goJ/eoODf3eEhH51hoV9comHfHCMiHpvj4h4b5OJd3CXiXVzmotyeJ2Pb32ejWyDnoBqipxwbZCZbHKTlXB1lJB0eJOMdnqQiHh8jIV6foiDfH+Ggn1/g4F+gIKAf4CBgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gYGAfoGBf36CgX99hIJ+fIWCfXyHg3x8iYN7fYuEen6Mg3h/jX93gY19eIKMfXmDi356g4l+e4OIfnyDhn59g4V+foOEf36Cg39/goJ/f4GBf3+BgYCAgYCAgICAgIB/gICAf4CBgH6AgYB9gYKAe4KDf3iDhH92hIV+c4aHfXCJiHxtjIl6a5CKeGuUi3ZsmIt0cJyOcXWfk258oJFqg6CAaYyfbWyUm2dxmZZsdZqRcXiYjHR6lIh2fI+FeX6Lg3t/h4J9f4SBfoCDgH+AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAfoGBgH2CgX98g4J/e4SCfnqGg316iIR8eouFenuNhnh9joR2f49/dYGPfHaDjnx4hI19eYWMfXqFin17hYh9fIWGfn2EhH5+g4N+f4KCf3+CgX9/gYF/gIGAf4CAgICAf4CAgH+AgYB+gIGAfIGCgHqCg393goR/dISGfnCGiH1siYp8aY2LemeRjHhmlY12aJmOc2ydkXFyoJdteqKVaYOigWePoGlrmJ1icJ6XaHSfkm53nY1yepiIdHyShXd+jYN6f4iBfH+FgX2Ag4B/gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CBgH6BgYB8goJ/e4ODf3mEg354h4R9d4mFe3eMh3p5j4l4fJGGdX+Sf3OCkXp0hJF6doaPe3iHjXx5h4t8e4eJfHyHh319hoV9foSDfn6Dgn5/goF/f4KBf4CCgX+AgICAgH+AgIB+gIGAfYCBgHyBgoB5gYN/doKFf3KEh35uhol9aYmLfGWNjXpikY94YpaPdWOakHNonpRwb6KcbHmkmWiDpIFmkaJlap2eXW+kmGR0pZJrd6KNb3qciHJ8loV1fo+DeX+KgXt/hoF9gIOAfoCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CAgH6AgYB9gYGAe4KCf3mDg393hYR+dYeGfXSKh3t0jYl5dpCLd3qSiXR/lH9ygpR4coWTd3WIkXp3iY97eYqNe3qKint7iYh8fIeGfH2GhH1+hIN+f4OCfn+CgX+AgoF/gICAgIB/gICAfoCBgH2AgYB7gYKAeYGEf3WChX9xhIh+a4aKfWaJjXxhjY96XpGReF2WknVem5NzZJ+XcGyjoGx3pZ1ng6WBZZOjYGmhn1dvqZlfc6uTZ3eojWx6oYlwfJmFdH6Sg3d/i4F6f4eBfYCEgH6AgoB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB+gIGAfIGCgHqCg393g4R/dYWGfnKHh3xxiol7cY6LeXSRjnd5lIxzfpWAcYOVdnGHlHV0ipN4doyQeXiNjnp5jIt6e4uIe3yJhnt9h4R8foaDfX+Egn5/g4F/f4OBf4CAgICAf4CBgH6AgYB9gIKAe4GDgHiBhH90goZ/b4SIfmmGi31jiY58XY2RelmRk3hYlpR1WZuVc1+gmnBpo6VrdaWiZoOmgmWWpFxppp9Rb6+ZW3Oyk2R3ro1peaaJbXydhXJ+lIN2f42Ben+IgHyAhIB+gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfYCBgHuBgoB5goN/doOFf3KFh35vh4h8bYuKe22PjnlxkpJ2d5WPcn6XgHCDl3RwiJZyc4yUdXWPknh3kI94eY+MeXqOiXl8i4Z6fYmEfH6Hg31/hYJ+f4OBfn+DgX6AgYCAgH+AgYB+gIGAfYCCgHqBg4B3gYR/c4KGf22DiX5nhox9YIiQfFmMk3pVkZV4UpaXdVSbmHNboJ1wZaSpa3Omp2aDpoJlmKRXaaugTG+1mVZzuJNgd7SNZnqriWt8oIVwfpaDdX+OgXl/iIB8gIWAfoCCgH+AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgH2AgoB7gYOAeIGEf3SDhn9whYh+bIeKfGmLjHtqj5B5bZOVdnWWknJ9mIFvhJhxb4qXb3KOlXN1kZJ2d5OPd3mSjHd6kIl4fI6HeX2LhXt+iIN8f4aCfX+EgX5/hIF+gIGAgIB/gIGAfoCBgHyAgoB6gIOAd4GFgHKCh39sg4p+ZYWNfV2IkXxVjJV6UJCYeE2VmXZPmppzVp+gcGGjrWtxpqxmg6aEZZukUmmvn0Zvu5lSdL6TXXe6jWN6sIhofKSFbn6ZgnR/kIF4gImAe4CFgH6AgoB/gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB9gIKAeoGDgHaBhX9yg4d/bYWJfmiIjHxli457ZpCTeGqUmHVyl5ZxfZmDboWZb26MmGxxkZZxdJWTdHeWkHV4lYx2epOJd3uQh3h9jYV6fomDe3+Hgn1/hIF+f4SBfoCBgH+Af4CBgH6AgYB8gIKAeoCDgHaBhYBxgod/a4OKf2OFjn5aiJJ8UouXe0uQmnhIlJx2Spqdc1Gfo3Bdo7JsbqWxZ4KmhmWdo09ptJ9Ab8GZTXTFkll3wI1gerSIZnynhG1+m4Jzf5GBeICKgHuAhYB9gIOAf4CBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAfICCgHmBg4B1gYV/cIOIf2qFi35liI58YYuQemKQlXhnlJx1cJiacXyahG6Gmm1ujphocZSWb3SYk3J2mZBzeJiMdHqWiXV7kod3fY6EeX6Lg3t/h4J8f4WBfoCFgX6AgYB/gH+AgYB+gIGAfICCgHqAg4B2gYWAcIGIf2qDi39hhI9+WIeUfU+KmHtHj5x5RJOedkWZn3RMnqZxWqK2bWyktmeBpYlmnqNMarieOnDHmEl0y5JWd8WMXXq5h2R9qoRrfp2Ccn+SgXeAi4B7gIaAfYCDgH+AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB5gYSAdIGGf26CiX9nhYx+YYiPfF2Mk3pdkJh4Y5SgdW6YnXF8moRuh5pqbpCZZXGXlmx0m5Nxdp2QcnicjHJ6mIl0fJSGdn2QhHh+jIN6f4iCfH+FgX2AhYB9gIGAf4B/gIGAfoCBgHyAgoB6gIOAdoGFgHCBiH9ogox/X4SQflWHlX1Mipp7RI6eeT+SoHdAl6J1SJypclagum1po7xogKOMZ5+hSWu7nTVxzZdEddGRU3jKi1t7vYZifa2Ean6fgnF/k4B3gIuAe4CGgH2Ag4B/gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH6AgYB8gIKAeICEgHOBhn9sgop/ZIWOfl2IkXxZjJV6WZCbeF+Vo3VsmKFxfJqFboiaZ26SmWJxmpZqdJ+Tb3egj3B5n4xxepuJc3yXhnV9koR3fo2Cen+JgXx/hoF9gIaAfYCCgH+Af4CBgH6AgYB8gIKAeYCDgHWAhYBvgYh/Z4KMf16EkX5ThpZ9SYmbfECNn3o7kaJ4O5akdUOarHNSnr5uZqHAan+hjmign0Zsv5swctKVQHbWj1B50IpYe8GGYH2wg2h/oYFwf5WAdoCMgHqAhoB9gIOAf4CBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB+gIGAe4CCgHeAhIBxgYd/aoKLf2GFj35aiJN8VYyXelWQnXhclKd1apikcXyahW6JmWRulJhecp2VZ3Wikm13pI9ueaKLb3ueiHF8mYV0fZOEd36Ognl/ioF7f4aBfYCGgH2AgoB/gH+AgYB+gIGAfICCgHmAg4B1gIWAb4GIgGeCjH9cg5F/UYWXfkaInHw8i6F7N4+keDeUpnY/mK50TpzBcGSexWt+n5BqoZ1EbcKZK3PWkzx33I5MetWJVXzGhV5+tIJmf6OBb4CWgHWAjYB6gIaAfYCDgH+AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfYCBgHuAg4B2gIWAcIGIf2iCjH9ehZB+VoiVfFCMmXpRkKB4WZSrdWiYqHF8mYRui5lhb5eXW3KglGV1pZFreKeObXmlim57oIdwfJuFc36Ug3Z/j4J5f4qBe4CHgH2AhoB9gIKAf4B/gIGAfoCBgHyAgoB5gIOAdYCFgG+BiIBmgY1/W4KSf0+EmH5Dh559OYqjezONpnkzkah3O5WwdUuZxHFhm8ltfZyTbKKaQm/FliZ12pE4eOGMSXrah1N8yoRcfreCZX+mgG6AmIB0gI2AeoCHgH2Ag4B+gIGAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CBgH2AgYB6gIOAdoGFgG+BiX9mgo1/W4WSflKIl3xMi5t6TZCjeFaUr3Vnl6pxfJiDb4yYXXCZllh0o5NjdqmQaXiqjGt6qIltfKOGb32chHJ+loN1f5CBeH+LgXuAh4B9gIaAfYCCgH+Af4CBgH6AgYB8gIKAeYCDgHWAhYBvgImAZoGNgFuCkn9Og5h+QYWffTeIpHwwi6h6L4+qeTeSsnZHlcdzX5fNb3uYlW6il0Byx5Midt6ONHnlikd73oZRfc6DWn+6gWN/qIBtgJmAdICOgHmAh4B9gIOAfoCBgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB9gIKAeoCDgHWBhoBtgYl/Y4KOf1mFk35PiJl8SIudekmPpnhTk7J1ZpascX2XgXCOlllynJRVdaaRYXesjmh5rYtqe6qIa3ylhW59noNxfpeCdX+QgXiAi4B7gIeAfYCHgH2AgoB/gH+AgYB+gIGAfICCgHmAg4B1gIWAb4CJgGaBjYBagZJ/TYKZf0CEn341hqV9LYmpfCyMq3o0j7R4RJLJdVyT0HJ6lJdxo5JAdMmPH3jhizF76YdEfeKET37Rglh/vYBigKmAbICaf3OAjn95gIeAfICDgH6AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAfYCCgHmAg4B0gYaAbIGKf2GDj39WhZV+S4eafESLoHpGj6l4UZK2dWaVrnJ+lX5xkJRWc5+SU3apj2B4r4xnerCJaHyshmp9poRtfp+CcX+YgXR/kYF4gIuAeoCHgHyAh4B9gIKAf4B/gICAfoCBgHyAgoB5gIOAdYCFgG+AiIBmgI2AWoGSgE2BmX8/g6B/M4SmfiuGqn0qia18MYu1ekGNyndaj9N1eI+bdaOOP3fKix1744gufeyFQn7lgk1/1IFXgL6AYYCqf2uAmn9zgI9/eYCHgHyAg4B+gIGAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB5gISAc4GGgGqBi39fg5B/U4WWfkiHnHxBi6J7Q46seFCRuXVmk65ygJN7c5KSUnWhkFJ4rI1ferKKZXuyh2d8roVpfqiDbX+ggXB/mIF0gJGAeICLgHqAh4B9gIaAfYCCgH+Af4CAgH6AgYB8gIKAeoCDgHWAhYBvgIiAZoCNgFuAkoBNgJmAP4GgfzKCpn8qg6t+KIWtfS+Htnw/ict6WIrVeHaKnnihiUJ7y4cbfeWELH/ugkB/54BMgNV/VoDAf2GBq39rgZt/c4GPf3mAh4B8gIOAfoCBgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB8gIKAeICEgHKBh4BpgYt/XYORf1CFmH5Eh558Poqke0GOr3lPkLx2Z5Guc4KRd3SVj093pI1Qeq+KXnu1iGR8tIVmfrCDaH+pgmx/oIFwgJiAdICRgHiAi4B7gIeAfYCGgH2AgoB/gH+AgIB+gIGAfYCCgHqAg4B2gIWAb4CIgGd/jIBbf5KATn+ZgD+AoIAygKaAKYGrgCeCrn8tg7d+PYTMfFaE1nt1hKF8n4NEf8qCG4DmgCuB735Ageh+S4HWfVaBwH5hgax+a4Gbf3OBj395gIeAfICDgH6AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAfICCgHiAhIBxgYeAaIGMf1uDkn9NhJl+QYeffTuKpns/jLJ5To6/dmiPrHWEjnJ3l4xLeqeKUHyyh159t4VjfraDZX+xgWh/qYBsgKCAcICYf3SAkX94gIt/e4CHgH2AhoB9gIKAf4B/gICAfoCBgH2AgoB6gIOAdoCFgHCAiIBnf4yAXH+SgE5/mIBAgJ+AM4CmgCqAq4AngK6ALYG3fz2BzH5VgdZ9c4Cjf55/R4LJfRyD5Xwqg+97P4Poe0uC1ntWgsB8YYKsfmuBm35zgY9/eYCHf3yAg4B+gIGAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB3gISAcIGIgGaBjX9Zg5N/SoSafj6HoX05iah7Pou1eU+MwXdqjKl3hopseZqJSXyqhlB+tIRefrmCY3+3gGWAsn9ogKl/bIGgf3CBmH90gZB/eIGLf3uAh399gIaAfYCCgH+Af4CAgH6AgYB9gIKAeoCDgHaAhYBwgIiAZ3+MgFx/koBPf5iAQYCfgDOApoAqgKqAJ4GugCyBt388gcx+VIHWfXKApX+df0qCyH0cg+V7KYPvej6D6HpLg9d7VYPBfGCCrH1qgZt+c4GPf3mBh398gIOAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB7gIKAd4CFgG+BiIBkgY5/VoOUf0iEnH48hqJ9N4iqfD2JuHpQisJ4bYmkeYmHZXydhUd/rYNQgLaBXYC6f2KBuH5kgbJ9aIGpfWyBoH5wgZd+dYGQfniBin97gYZ/fYCFgH2AgoB/gH+AgIB+gIGAfYCBgHuAg4B3gIWAcYCIgGh/jIBdf5GAT3+YgEF/n4A0gKWAKoCqgCeBroAsgbd/O4HMflSB1X1ygKZ/nH9Mgsd9HYPkeyiD73o+g+l6S4PXe1WCwXxggq19aoGbfnOBj395gYh/fICDgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgYB+gIGAe4CDgHaAhYBugYmAYoGOf1SClX9GhJ1+OoWjfTaHrHw+h7p6UofCeXGFnnuMg1+An4FGgq9/UYK4fV6Cu3xigrh7ZIKxfGiCqHxsgp99cYKWfXWBj355gYp/e4GGf32AhYB+gIGAf4B/gICAfoCBgH2AgYB7gIOAd4CEgHGAh4Bpf4uAXX+RgFB/mIBCf56ANIClgCuAqoAngK6ALIG3fzuBy35TgdV9cYCnf5p/T4HGfR6D5Hwng+97PYPpe0qD2HtVgsJ8YIKtfWqBnH5ygY9/eYGIf3yAg4B+gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gIGAfYCBgHqAg4B1gIWAbYGJgGGBj39TgpZ/RIOefjmEpH42ha19P4W8e1WDwHt1gZZ+j39ag6J9RoSwfFKEuXteg7t6YoO4emWDsHtog6d8bYKefHKClX12gY5+eYGJf3yBhX99gISAfoCBgH+Af4CAgH+AgYB9gIGAe4CDgHeAhIBxgIeAaX+LgF5/kYBRf5eAQn+egDWApYArgKqAJ4CugCuBt386gct+UoHVfnCAqH+Zf1GBxn4fguN8JoLvezyC6XtKgth8VILCfGCCrn1qgZx+coGPf3iAiH98gIOAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH2AgYB6gIOAdICGgGyBioBfgZB/UYKXf0KEnn44haV+N4WvfEGFvntZg757eYGOf5F+VYSkfUaFsntUhLp6X4O7emKDt3plg696aYOme26CnHxygpR9doGNfnmBiH98gYV/foCEgH6AgYB/gH+AgIB/gIGAfYCBgHuAgoB3gISAcoCHgGp/i4Bff5CAUX+XgEN/noE1f6WAK3+qgCeAroArgLd/OYHKflGB1X5vgKp/mH9UgcV+IILjfCWC73w7gup7SYLZfFSCw31fgq5+aoGcfnKBj394gIh/fICDgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB9gIKAeYCDgHSBhoBqgYt/XoKRf0+DmH9BhJ9+N4WmfTeGsXxEhcB6XYO6enyAhYCUflGEpnxIhbN6VoS6eV+Eu3ljg7Z5ZoOuemqDpHtugpt8c4KTfXeBjH56gYh/fIGEf36AhIB+gIGAgIB/gICAf4CBgH2AgYB7gIKAeICEgHJ/h4Bqf4uAYH+QgVJ/loFEfp2BNn6kgSx+qoEnfq6BK363gDl/yn9Qf9R/bn6sgJd+V4LEfSGC4nwlgu97OoLqfEmC2XxUgsN9X4KufmmBnH5ygZB/eICIgHyAg4B+gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfYCCgHmAg4BzgYeAaYGLf1yCkn9NhJl+P4WgfTeGqH04hrR7R4XCeWGDtHuAgHyAl35Nhah7SYW1eleEu3lghLp5Y4S1eWaDrHpqg6N7b4KZfHSCkn13gYt+eoGHf32BhH9+gIOAfoCBgICAf4CAgH+AgYB+gIGAe4CCgHiAhIBzf4eAa3+KgGB/j4FTfpaBRX6dgTd9pIEsfamCKH2ugit8t4E4fMmBT3zUgW18roKVe1uDwnsjg+F6JIPuejmD6ntIg9l8VILDfV+Crn5pgZx+coGQf3iAiIB8gIOAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB4gISAcoGHgGiCjH9ag5J/S4Safj6GoX02h6l8OYe2ekqFwnlmg657hIB0gZp9S4are0uGtnlZhLt4YIS6eGOEs3lng6t6a4Ohe3CCmHx0gpB9eIGLfnuBhn99gYR/foCDgH+AgYCAgH+AgIB/gIGAfoCBgHyAgoB4gISAc3+GgGx/ioFhfo+BVX6VgUZ9nIE5fKOCLXupgih7roIreraCOHrIgk5604NrebCEknlghcB5JoTgeSSD7Xk4g+l6SIPZe1SCw3xfgq59aYGcfnKBkH94gIiAfICDgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB8gIKAeIGEgHGBiH9mgo1/WIOTfkmFm348hqJ9NoerezuHuXlNhcJ4aoKme4h/a4KdfEmGrXpNhrh5WoS7eGGEuXhkhLJ5Z4OpemyDn3txgpd8dYKPfnmBin57gYZ/fYGDf36AgoB/gIGAgIB/gICAf4CBgH6AgYB8gIKAeX+EgHR/hoBtf4qBY36OgVZ9lYFIfJuCOnuigi96qIMpea2DLHi2gzh4x4NNd9KEanexhpB3ZYa9dymG3nclhOx4OIToekiD2HtUgsN8X4KufWmBnH5ygZB/eICIgHyAg4B+gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAe4CCgHeBhIBvgYh/ZIKOf1aElX5HhZx9O4ekfDaHrXs9h7x5UYTAeXCAnX2MfWOFoHpIiK94T4e5dlyGu3Zhhbh3ZIWxeGiEp3ltg557cYOVfHaCjn15gYl+fIGFf32Ag39/gIKAf4CAgICAgICAgH+AgIB+gIGAfICCgHl/g4B0f4aAbX+JgWR+joFYfZSBSnyagjx7oYMxeaeDK3ishC13tYQ4dsWFTXXQhmh1s4eNdWqIunUth9t2JYXqdziE53lIg9d7VIPDfF+Crn1pgZx+coGQf3iAiIB8gIOAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHuAgoB2gYWAboKJf2KDj39UhJZ+RYWdfjqGpX03hbB8QIO+eleAvHt2e5OCkHhciaN1SIqxdFGJuXNdh7pzYoa2dWWGrnZphaV4boSbenODk3x3go19eoGIfnyBhX9+gIN/f4CCgH+AgICAgICAgIB/gICAfoCBgHyAgoB6f4OAdX+FgG5+iYFlfo2BWX2Tgkx7mYI+eqCDM3imhC12q4UudbSFOHTDhkxzzodnc7SJinNvibd0MYjYdSaG53c4hOV5SIPXelWDwnxfgq59aYGcfnKBkH94gIiAfICDgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH2AgYB6gIOAdYGFgG2BiX9hgo9/UoOXfkSEnn46hKZ+OYOxfUWAvnxce7Z/e3eIhpNzV4ymcUmNsnBUirlwX4i5cWOHtHNmhqx2a4WieG+EmXp0g5F8d4KLfXqBh359gYR/foCCf3+AgoB/gICAgICAgICAf4CAgH6AgYB9gIKAen+DgHZ/hYFvfoiBZn2NgVt8koJOe5iDQXmfgzZ3pYQvdaqFL3OyhjlywYdMccyJZnG1i4dxdIuzcjaI1HQohuR2N4XjeEiE1ntVg8J8YIKufWmBnX5ygZB/eICIgHyAhIB+gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgYB9gIGAeoCDgHSBhoBrgYp/X4KQf1GDl39Dg59+O4KnfjyAs35KfL1+Y3eugoFyfYqXb1OPp25MjrNtV4u4bmCJt3BkiLFyaIepdWyFn3hxhJd6dYOQfHiCin17gYZ+fYGDf36AgoB/gIGAf4CAgICAgICAgH+AgIB+gIGAfYCBgHp/g4B3f4WBcH6IgWh9jIFdfJGCUXqXg0R4noQ4dqOFMXSphjFysYc6cL+ITG/KimVvtoyEb3mMr3E8idBzKobhdTiF4XhIhNR6VYPCfGCCrn1qgZ1/coGQf3iAiIB8gISAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfYCCgHmAg4BzgYaAaoGLf16CkX9Qgph/Q4Kffz2AqH9AfbR/UHi7gGpzpYaGbnSOmWxRkalrT4+ya1uMtmxiirRvZomucmqHpXVuhZx4coSUenaDjnx5gol+fIGFf32Bg39/gIKAf4CBgH+AgICAgICAgIB/gICAf4CBgH2AgYB7f4KAd3+EgXJ+h4FqfYuBX3yQglN6loNGeJyEO3WihTRzp4Yzca+IO2+8iUttyIxjbbaNgm5+jatwQorMci2H3nU4hd94SYTTelWDwXxggq5+aoGcf3KBkH94gIiAfICEgH6AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB5gISAcoGHgGmBi39dgZF/T4GYf0SAn4BAfqiARXq0gFZ1toNwb5qJimtskZxpUZOpaFOQsWlejbNrZIqwbmiJqnJrh6J1b4WZeHSEknt3g4x8eoKHfnyBhH9+gYJ/f4CBgH+AgYCAgICAgICAgICAf4CAgH+AgYB9gIGAe3+CgHh/hIFzfoeBa32KgWF8j4JWeZWDSXebhD51oIY3cqaHNm+tiDxtuYpLbMWNYmy3j39shI6mbkiLyHEwh9p0OYXceEmE0npWg8B8YIKufmqBnX9ygZB/eICIgHyAhIB+gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB8gIKAeICEgHKBh4BogYyAXIGSgFCAmIBGfp+ARHuogUt3s4JdcbCFd2yQjY1oZpOdZ1OUqWdYkK9oYY2wa2eLrW5qiaZybYeednGFlnl1hJB7eIKKfXuChn59gYR/foGCf3+AgYB/gIGAgICAgICAgICAgH+AgIB/gIGAfoCBgHx/goB5f4SBdH6GgW19iYFke46CWHmTg013mYVCdJ+GOnGkhzhuq4k+bLaLTGvCjmFqt5B8a4mPoW1OjMNwNIjWdDqF2XdJhNB6VoPAfGCCrX5qgZ1/coGQf3iAiIB8gISAfoCBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAfICCgHiAhIBxgYeAaIGMgFyAkoBRf5iASX2fgUh5qIJRdLCDZG6piH1phpCPZmKVnmVVlKhmXJCtaGSNrWtpi6lvbImic2+Hm3ZzhZN5d4ONe3mCiX18gYV+fYGDf3+Agn9/gIGAgICBgICAgICAgICAgICAgICAf4CAgH6AgYB8f4KAeX+DgXV+hYFufYmBZnuNglt5koNQd5iFRXSdhj1woog7bqiJP2uzjExpv45gabeReWqOkJxsVo29cDiI0XM7hdZ3SoTOeleDv3xhgq1+aoGdf3KBkH94gIiAfICEgH6AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHyAgoB3gISAcYCIgGeAjIBdf5GAUn6XgUx7noJNdqeDV3GthWtroYuBZn6TkWRglp5kWZSmZWCQqmhnjalra4qkb26InnNxhpd3dYSReniDi3x7god9fYGEf36Bgn9/gIGAf4CBgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAfX+CgHp/g4F2foWBcH2IgWh7jIJeeZGDU3aWhUlzm4ZBcKCIPm2mikFqsIxNaLuPX2i3knZok5GXa12OuG89icxzPYXSd0qEzHpXg759YYKtfmqBnX9ygZB/eICIgHyAhIB+gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB7gIKAd4CEgHCAiIBogIyAXn+RgVV8l4JQeZ2DU3SmhF5uqIhxaZiOhWV3lJNjYJaeZF2TpGVkj6ZoaoylbG2KoHBwiJp0c4aUeHaEjnp5g4l8e4KGfn2Bg39+gYJ/f4CBgICAgYCAgICAgICAgICAgICAgICAgIB/gICAfoCBgH1/gYB7f4OAd36EgXJ9h4Fqe4uCYXmPg1d2lIVNc5mGRXCeiEFspIpEaq2MTWi4kF5ntZJ0Z5eSkmplj7JuQonHcz+GzndLhMl6WIO9fWGCrX5qgZ1/coCRgHiAiYB8gISAfoCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+gIGAe4CCgHeAhYBwgIiAaH+MgF9+kYFYe5aCVXechFlypIZlbKOKd2eQkIdkc5aTY2GWnGRhkqJmaI6jam2LoG5wiZxycoeWdXWFkXl4hIx7eoKIfXyChX5+gYN/f4GCf3+AgYCAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB+f4GAe3+CgHh+hIFzfYaBbXyKgmR5joNad5KFUXOXhklwnIhFbKGKRmmpjU5ntJBdZrSTcWebk41pbZCsbUiKwnJChsp2TITHeliDu31igqx+aoGdf3KAkYB4gImAfICEgH6AgoB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gIGAfoCBgHuAg4B3gIWAcH+IgGl+i4FhfJCCW3mVg1p1m4Vfb6CHa2qdjHtliJKJY3CWk2NklZtkZpGeZ2yNn2tvi5xvcoiYc3SGk3d3hY55eYOJfHuChn19gYR+foGCf3+AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfoCBgHx/goB5foOBdX2FgW98iIJneoyDXneRhVVzlYZNcJqISGyfiklppo1QZ7CQXWayk29mnpSIaHSRpmxPi7xxRYbGdk2ExHpZg7p9YoKsfmqBnX9ygJGAeICJgHyAhIB+gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH2AgYB7gIOAd4CFgHF/h4FqfouBY3uPgl94k4Rfc5mGZW6diXBplo5/ZYKTimNulpNkZ5SYZmqQm2lvjJttcoqYcXSIlHR2ho94eYSLenuDh3x8goV+foGDf3+Bgn9/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB9f4KAen+DgXZ+hYFxfIeCanqLg2F3j4RZdJOGUXCYiExsnIpMaaOMUWaskF1lsJNtZaCUg2d7kqBrVoy2cEiHwXVOhMB6WoO4fGOCq35qgZ1/coCRgHeAiYB7gISAfoCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgYB9gIGAe4CDgHd/hIByfoeBbH2KgmZ6joNjdpKEZHGXh2psmIp2aJCPgmV9lItkbpWSZWqSlmdujpdrcouWbnSJlHJ2h5B2eIWMeXqDiXt8goZ9fYGEfn6Bgn9/gYF/f4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfX+BgHt/goF4foSBc3yGgm16ioNleI2EXXSRhlVxlYhQbZmKT2mfjFNmqJBdZa2TbGWhlX9mgpKZal6NsHBNiLx1UIS9eVqDtnxjgqt+a4Gdf3KAkoB3gImAe4CFgH6AgoB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gIGAfYCBgHuAgoB3f4SAc36HgW58iYJpeYyDZ3WQhWlwlIhwa5SLemeKkIRlepSLZXCTkGdukJNpcY2UbXWKknB3iJB0eIaNd3qEiXp7g4d8fYKEfn6Bg39/gYJ/f4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf4CBgH5/gYB8f4KBeX6DgXV9hoJve4iDaHiMhGF1j4VZcZOHVG2XiVJqnIxVZ6SPXWWpk2tlopV7ZoiTk2pljqlvUoi2dFKFuXlbg7R8ZIKqfmuBnX9ygJKAd4CKgHuAhYB+gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CBgH6AgYB7f4KAeH+EgXR9hoFwe4iCbXiLhGx0joZucJGIdGuPjH1ohZGFZ3mTimdykY5pco6QbHWLkG93iY9yeYeMdnqFinl7hId7fIKFfX6Cg35+gYJ/f4GBf3+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB+f4GAfX+CgXp+g4F2fYWCcnuHgmt5ioRkdo6FXnKRh1hulYlWapmLV2egjl5lppJqZaKVeGaNlI1pbY+jbleJsXNVhbV4XIOyfGSCqX5rgZ1/coCSgHeAioB7gIWAfoCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgYB+gIGAfH+CgHl+g4F2fYWCc3uHg3B3iYRwc4yGc2+NiXhsi41/aYKQhWl4kYlpdI+Ma3WMjW53io1xeYeLdXqGiXd7hId6fIOFfH2ChH1+gYJ+f4GBf3+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgH1/gYB7foKBeH2EgXR8hoJueYmDaHaMhWJzj4Zcb5KIWWuWi1ponI5fZqKRaWWhlHZmkJSIaHSQnW1diqtyWIawd12Dr3tlgqd+bIGcf3KAkoB3gIqAe4CFgH2AgoB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfoCBgHx/goB6foOBd32EgnV6hoN0d4eEdHOJh3dwiol7bYeNgWt/j4VreY+HbHeNiW54iopxeoiJdHuGiHd8hYd5fYOFe36ChH1+goJ+f4GBf3+BgX+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH+AgYB+f4GAfH+CgXl+g4F2fIWCcXqHg2t3ioRmdI2GYHCQiF1tk4pdaZiNYWeekGlln5R0ZpOUg2h7kZdsY4ulcVuHrHZfhKx6ZoKmfWyBnH9ygZKAd4CKgHuAhYB9gIKAf4CBgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH6AgYB9f4KBe36CgXl8g4J4eoSDd3eGhXh0h4d6cYeJfm6EjIJtfo2EbnqNhm95i4dxe4iHdHyGh3Z9hYZ5fYSEe36Dg3x+goJ+f4GCf3+BgX+AgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfn+BgH1/goF7foOBeH2EgnR7hoNveImEaXWLhWRyjodhbpGJYGqVjGNomo9pZp2Tc2aVlH9ogJKRa2qMn3Bfh6d2YYSoemeDpH1tgZt/coGSgHeAi4B7gIWAfYCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/f4GAfn+BgXx+goF7fIKCenqDg3p3hIR7dYWGfXKEiX9xgouCcH6Lg3F8ioRyfIiFdH2GhXZ9hYR4foSDen6Dg3x/goJ9f4GBfn+BgX+AgIF/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH9/gYB+f4GAfH6CgXl9g4F2e4WCcnmHg212iYVoc4yGZW+OiGNskotlaZaOameakXJnlZN8aIWSi2twjZlwZIiidWOFpXlog6F8boKafnOBkn93gIuAe4CGgH2Ag4B/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAf3+AgH5/gYF+foGBfXyCgn17goN9eIKEfXaDhn91goeAdICJgXR+iYJ0fYiDdn6Gg3d+hYN5f4SCe3+Dgnx/goF9f4GBfoCBgX+AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfn+BgH1/goF7foOBeHyEgnR6hoNwd4iEbHSKhmhxjIhnbY+KZ2qTjWtol5ByaJWSemiJkodrdo6Ub2iJnXRmhqF4aYOffG+CmX5zgZF/d4CLgHuAhoB9gIOAf4CBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH9/gIB/f4CBf36BgX59gYJ+fIGCf3qBg395gYSAeIGGgHeAhoF4f4aBeH+FgXl/hIF7f4OBfH+CgX2AgoF+gIGBf4CBgH+AgIB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH9/gYB+f4GBfH6CgXp9g4J3e4WCc3mGhHB2iIVsc4qHam+MiWpsj4ttapOOcmmTkXlpi5KDa3yPj25tiphzaYadd2uEnHtwgpd9dIGRf3iBi4B7gIaAfYCDgH+AgYB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gIGAfoCBgH2AgYB9gIKAfICDgHyAg4B8gIOAfICDgH2AgoB9gIKAfoCBgH6AgYB/gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIB/gICAfn+BgH1/gYF8foKBenyDgnd7hIN0eIaEcnaHhXBziYdvcIuJcG6Oi3NskI55bIuPgG2Ajolvc4qSc22Hl3duhJh6cYKVfXWBj394gYp/e4CGgH2Ag4B/gIGAf4CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/gICAf4CAgH+AgIB/gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgH+AgIB/f4GAfn+BgXx+goF7fYOCeXuDgnd5hIN2d4aEdXWHhnVziYh3couKenGJi35xg4uFcnmJi3V0hpB4c4SRe3WCkH13gYx+eoGIf3yAhYB+gIKAf4CBgH+AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH9/gYB+f4GBfn6BgX19goF8fIKCe3uDgnp6hIN6eIWEeneGhnx2hod+doOHgXd+hoV4eYWJeniDinx5gop9eoGIf3yBhn99gISAfoCCgH+AgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf4CAgH9/gIB/f4GAfn+BgX5+gYF+fYGBfX2Cgn18goN+e4ODf3uChIB7gIOCfH2DhHx8goV9fIGFfn2BhH9+gIN/foCCgH+AgYB/gIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAf3+AgH9/gIB/f4GBf3+BgYB/gYGAfoCBgH5/gYF/f4GCf3+Bgn9/gIKAf4CBgH+AgYCAgIGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=="}};
const browFields712=new WeakMap();
function browField712(maps,wr) {
    const row=pairs712[maps?.uv];
    if(!row || !wr || maps.packed!==2)return null;
    if(browFields712.has(wr))return browFields712.get(wr);
    const {x,y,w,h}=row, im=wr.image;
    if(im?.width!==4096 || im.height!==4096 || im.data?.length!==33554432)return null;

    let hash=2166136261;
    for(let r=y;r<y+h*4;r++){
        const a=2*(4096*r+x);
        for(let i=a;i<a+8*w;i++)hash=Math.imul(hash^im.data[i],16777619);
    }
    if((hash>>>0)!==row.hash){browFields712.set(wr,null);return null;}
    const bytes=Uint8Array.from(atob(row.data),c=>c.charCodeAt(0));
    const map=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);
    map.flipY=false;
    map.generateMipmaps=true;
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;
    map.colorSpace=THREE.NoColorSpace;
    map.needsUpdate=true;
    const out={map,x,y,w,h};
    browFields712.set(wr,out);
    return out;
}
export function skinMaterial(src, U, lut, opts = {}) {
    const { attribute, uv, vec2, vec3, vec4, float, texture, mix, smoothstep, exp2, sqrt, positionGeometry, fwidth,
        normalView, normalMap } = THREE;
    const m = new SkinNodeMaterial();

    const S1 = K.SKIN1 || null;
    const SM = S1 && U.skinMaps && src?.userData?.set && U.skinMaps.uv === src.userData.uv_fingerprint
        ? (U.skinMaps.sets[src.userData.set] || null) : null;

    const PK = !!(SM && U.skinMaps.packed === 2);
    const nOf = (s) => (PK ? vec3(s.rg.mul(2.0).sub(1.0),
        float(1.0).sub(s.r.mul(2.0).sub(1.0).pow2()).sub(s.g.mul(2.0).sub(1.0).pow2()).max(0.02).sqrt()) : s.rgb.mul(2.0).sub(1.0));
    const lo = (map) => Math.log2(4096 / (map?.image?.width ?? 4096));
    if (SM) {
        const o = Object.create(src);
        if (SM.N) o.normalMap = SM.N;
        if (SM.PIGMENT) o.emissiveMap = SM.PIGMENT;
        if (SM.SURFACE) o.thicknessMap = SM.SURFACE;
        if (SM.AUX) o.aoMap = SM.AUX;
        if (PK) { o.clearcoatNormalMap = SM.MACRO || null; o.iridescenceThicknessMap = null; }
        src = o;
    }

    const own = PK && src.userData.set === 'HEAD' && S1.AGE?.DEEP_LINES && U.ownLines && RELIEF.WINDOW[U.skinMaps.meta?.sex] && U.skinMaps.meta.landmarks?.HEAD && opts.geometry?.index ? U.ownLines : null;
    if (own) {
        const g = opts.geometry.attributes;

        const lining = src.userData.part === 'mouth_lining';
        Object.assign(own, { sex: U.skinMaps.meta.sex, L: U.skinMaps.meta.landmarks.HEAD, ...(lining ? {} : { geo: { position: g._restbase || g.position.clone(), uv: g.uv, index: opts.geometry.index } }) });
        m.agedLines = false;
        own.materials.push(m);
        setOwnLines(U, own.own, own.old, U.ownNeck?.out);
    }

    const ownN = PK && S1.AGE?.DEEP_LINES && U.ownNeck && NECK.AT[U.skinMaps.meta?.sex] && U.skinMaps.meta.landmarks?.BODY ? U.ownNeck : null;
    if (ownN) {
        Object.assign(ownN, { sex: U.skinMaps.meta.sex, L: U.skinMaps.meta.landmarks.BODY });
        m.agedLines ??= false;
        ownN.materials.push(m);
        setOwnNeck(U, ownN.own, ownN.old, ownN.out);
    }
    let maskA = null, maskB = null, wrLine = null, underSoft = null;
    {
        const LM = SM && U.skinMaps.meta?.landmarks ? U.skinMaps.meta.landmarks[src.userData.set] : null;
        if (LM) {
            const R = skinRegions(src.userData.set, LM,
                (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0));
            maskA = R.A;
            maskB = R.B;
            underSoft = R.underSoft || null;
        }
    }

    const S2 = K.SKIN2 || null;
    let Z2 = null, sideOf = null;
    {
        const LM = S2 && SM && U.skinZones && U.skinMaps.meta?.landmarks ? U.skinMaps.meta.landmarks[src.userData.set] : null;
        if (LM) {
            let far = null;
            if (U.skinSides && src.userData.set === 'HEAD') {
                const at = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0);
                sideOf = at.x.div(at.x.abs().add(7.0)).toVar(); far = vec3(at.x.sub(U.skinSides.z), at.y.sub(sideOf.mul(U.skinSides.y)), at.z);
            }
            Z2 = skinZones2(src.userData.set, LM,
                (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0), far);
        }
    }

    let lakeOut = null, lakePocket = null, lakeHollow = null, lakeFill = null, tearWall = null;
    let cornerSky=null, eyeFront=null, echoAt=null, marginEcho=null, noseBack=null, lakeOpen=null;
    {
        const EC = K.EYE_CORNER || null;
        const LM = EC && SM && src.userData.set === 'HEAD' && U.skinMaps.meta?.landmarks ? U.skinMaps.meta.landmarks.HEAD : null;
        if (LM) {
            const pr = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0);
            const u = pr.x.abs().sub(LM.ex), v = pr.y.sub(LM.ey), w = pr.z.sub(LM.ez);
            const d = vec2(u.sub(EC.AT[0]), v.sub(EC.AT[1])).length();
            if (K.RIM && K.RIM.ECHO) { const E = K.RIM.ECHO; echoAt = smoothstep(0.35, 1.10, vec2(u.sub(E.AT[0]).div(E.R[0]), v.sub(E.AT[1]).div(E.R[1])).length()).oneMinus().mul(smoothstep(4.0, 7.0, w)); }
            if (K.RIM) eyeFront = smoothstep(0.86, 1.10, vec2(u.sub(0.5).div(19.0), v.add(0.5).div(11.0)).length()).oneMinus().mul(smoothstep(-6.0, 1.0, w));
            if (K.NOSE_LIGHT) {
                const NL = K.NOSE_LIGHT, place = smoothstep(NL.U[0], NL.U[1], u).mul(mix(float(1.0), float(NL.LOW), smoothstep(NL.V[0], NL.V[1], v))).mul(smoothstep(NL.END[0], NL.END[1], u)).mul(smoothstep(-24.0, -14.0, v)).mul(smoothstep(24.0, 15.0, v)).mul(smoothstep(-4.0, 3.0, w)).mul(NL.SKIN);
                const X = eyeAxes(U, pr.x.sign()); noseBack = (L, lightNode) => place.mul(noseFlank(X, L, THREE.positionWorld.sub(X[0].mul(u).add(X[1].mul(v)).add(X[2].mul(w)).mul(1e-3)), lightNode));
            }
            if (K.RIM?.SHELF?.MARGIN) {
                const M = K.RIM.SHELF.MARGIN, e = vec3(u, v, w), r = e.length(), N = THREE.normalWorldGeometry, looks = vec3(N.dot(U.mouthU).mul(pr.x.sign()), N.dot(U.mouthN.cross(U.mouthU)), N.dot(U.mouthN)).dot(e).div(r).negate();
                marginEcho = smoothstep(M.FACE[0], M.FACE[1], looks).mul(smoothstep(M.R[0], M.R[1], r).oneMinus()).mul(smoothstep(-0.5, 1.5, v).oneMinus()).mul(THREE.float(M.SHARE));
            }
            const zone = float(1.0).sub(smoothstep(EC.NASAL[0], EC.NASAL[1], u))
                .mul(float(1.0).sub(smoothstep(EC.REACH[0], EC.REACH[1], d)))
                .mul(smoothstep(-16.0, -10.0, w));
            const PO = EC.POCKET || null;
            if (PO) {
                lakeHollow = float(1.0).sub(smoothstep(PO.DEPTH_MM[0], PO.DEPTH_MM[1], w)).mul(zone);
                lakePocket = lakeHollow.mul(float(1.0).sub(smoothstep(PO.WITHIN_MM[0], PO.WITHIN_MM[1], d)));
            }

            lakeFill=smoothstep(1.6,6.9,d).oneMinus().mul(smoothstep(-5.,2.,w)).mul(smoothstep(7.,12.,w).oneMinus());

            const lip=smoothstep(6.,7.4,w).mul(smoothstep(9.,11.4,w).oneMinus())
                .mul(smoothstep(2.4,5.2,u.add(14.05).abs()).oneMinus())
                .mul(smoothstep(-7.8,-5.15,v)).mul(smoothstep(-2.8,-1.9,v).oneMinus());
            const slope=v.add(3.45).negate().mul(.085).add(.411).clamp(.27,.51);
            lakeFill=lakeFill.max(slope.mul(lip).div(.305));

            const inner=u.add(11.6);
            const span=smoothstep(.25,2.65,inner.abs()).oneMinus();
            const lower=smoothstep(.39,1.48,v.add(2.62).sub(inner.mul(.10)).abs()).oneMinus();
            const upper=smoothstep(.32,1.53,v.add(.23).sub(inner.mul(.17)).abs()).oneMinus();
            const wall=smoothstep(3.1,4.4,w).mul(smoothstep(6.35,7.72,w).oneMinus())
                .mul(smoothstep(4.4,5.96,w).mul(.40).add(.60));
            tearWall=span.mul(wall).mul(lower.max(upper.mul(.74)));

            const cheek=vec2(u.add(13.95).div(5.25),v.add(3.04).div(3.15)).length();
            cornerSky=smoothstep(.38,1.12,cheek).oneMinus()
                .mul(smoothstep(4.3,5.96,w)).mul(smoothstep(9.5,12.3,w).oneMinus());
            lakeOpen = mix(float(EC.OPEN[0]), float(EC.OPEN[1]), smoothstep(-15.5, -12.0, u));
            lakeOut = zone;
        }
    }

    const TEX = !!(src && src.emissiveMap && src.thicknessMap && src.aoMap && src.normalMap);

    let rimWeight=null, rim549=null, lipContact559=null;
    if (K.MOUTH && opts.geometry?.attributes?.position) {
        const g=opts.geometry, count=g.attributes.position.count;
        const line=({"634":[[458],[459],[460],[461],[462],[463],[464],[465],[466],[467],[468],[469],[470],[471],[472],[473],[474],[475],[476],[477],[478],[479],[480],[481],[482]],"11392":[[9436,9437],[9441,9442],[9446,9447],[9451,9452],[9456,9457],[9486,9487],[9481,9482],[9476,9477],[9471,9472],[9464,9465],[9466,9467],[9397,9398],[10603,10604,10605],[4109,4110],[4178,4179],[4176,4177],[4183,4184],[4188,4189],[4193,4194],[4198,4199],[4168,4169],[4163,4164],[4158,4159],[4153,4154],[4148,4149]],"642":[[466],[467],[468],[469],[470],[471],[472],[473],[474],[475],[476],[477],[478],[479],[480],[481],[482],[483],[484],[485],[486],[487],[488],[489],[490]],"11381":[[9443,9444],[9448,9449],[9453,9454],[9458,9459],[9463,9464],[9493,9494],[9488,9489],[9483,9484],[9478,9479],[9471,9472],[9473,9474],[9404,9405],[10610,10611],[4101,4102,4103],[4172,4173],[4170,4171],[4177,4178],[4182,4183],[4187,4188],[4192,4193],[4162,4163],[4157,4158],[4152,4153],[4147,4148],[4142,4143]]})[count];
        if (line && (count<1000)===!!g.attributes._lip) {
            const key=count<1000?'_lip':'mouthSock', attr=g.attributes[key];
            const m=count<1000?2:1;

            const pos=g.attributes._restbase;
            const paired=m===2 && attr?.isInterleavedBufferAttribute &&
                pos?.data===attr.data && attr.data.stride===5 && attr.offset===0 && pos.offset===2;
            if (attr && (!attr.isInterleavedBufferAttribute || paired || attr.withRim550)) {
                if (attr.itemSize===m) {
                    const data=new Float32Array(count*(m+1));
                    for (let i=0;i<count;i++) {
                        data[i*(m+1)]=attr.getX(i);
                        if (m===2) data[i*3+1]=attr.getY(i);
                    }
                    line.forEach((ids,i)=>{
                        for (const id of ids) data[id*(m+1)+m]=Math.min(1,(13-Math.abs(i-12))*.32);
                    });
                    if (count===11381) {

                        const packed=new Float32Array(3*count);
                        for (let i=0;i<count;i++) {
                            packed[3*i]=data[2*i];
                            packed[3*i+1]=data[2*i+1];
                            packed[3*i+2]=data[2*i+1];
                        }
                        for(const [a,b,w] of [[9507,4206,0.26],[9508,4207,0.82],[9509,4208,1.0],[9510,4209,1.0],[9511,4210,1.0],[9512,4211,1.0],[9513,4212,0.94],[9514,4213,0.87],[9500,4199,0.69],[9499,4198,0.35],[9403,4100,0.08],[9551,4250,0.25],[9533,4232,0.69],[9534,4233,0.54],[9537,4236,0.27],[9539,4238,0.1]]) packed[3*a+2]=packed[3*b+2]=w;
                        g.setAttribute(key,new THREE.BufferAttribute(packed,3));
                    } else if (paired) {
                        const points=new Float32Array(count*6);
                        for (let i=0;i<count;i++) {
                            points.set(data.subarray(i*3,i*3+3),i*6);
                            points.set(pos.data.array.subarray(i*5+2,i*5+5),i*6+3);
                        }
                        const buff=new THREE.InterleavedBuffer(points,6);
                        g.setAttribute(key,new THREE.InterleavedBufferAttribute(buff,3,0));
                        g.setAttribute('_restbase',new THREE.InterleavedBufferAttribute(buff,3,3));
                    } else g.setAttribute(key,new THREE.BufferAttribute(data,m+1));
                    g.attributes[key].withRim550=true;
                }
                if (g.attributes[key].withRim550) {
                    const packed=THREE.attribute(key,m===2 || count===11381?'vec3':'vec2');
                    if (count===11381) lipContact559=packed.z;
                    rimWeight=m===2?packed.z:packed.y;
                }
            }
        }
    }
    let pig, surf, aux, nDetail = null, nMacro = null, varMap = float(0.0), aoMS = null, deepT = null;
    let poreShade = null;
    let poreAmp = null, poreDot = null, leather = null, poreGrows = null;
    let lipWide = null, lipInner = null, lipCode = null;
    let melSoft = null, poreBoth = null, poreRound = null;
    let nDiff = null, foldW = null, foldContact = null;

    const R5 = K.R5A || {};
    const mmUV = TEX && (R5.T2 || R5.T7 || SM) ? mmPerUV(opts.geometry) : null;
    let microVar = null, cavity = null;
    if (TEX) {
        dataMaps(src);
        const st = uv();

        if (src.iridescenceThicknessMap) deepT = texture(src.iridescenceThicknessMap, st);

        if (K.MICRO_SHADOW) {
            const tsz = float(src.aoMap.image?.width ?? 4096);
            const ex = st.dFdx().mul(tsz), ey = st.dFdy().mul(tsz);
            const lod = THREE.log2(ex.dot(ex).max(ey.dot(ey)).max(1.0e-8)).mul(0.5);
            aoMS = texture(src.aoMap, st).level(lod.add(K.MICRO_SHADOW_BIAS).max(K.MICRO_SHADOW_LOD_MIN - lo(src.aoMap))).r;
        }

        let pT = texture(src.emissiveMap, st);
        const sT = texture(src.thicknessMap, st), aT = texture(src.aoMap, st);

        if (PK) deepT = vec3(pT.a, 0.0, src.clearcoatNormalMap ? texture(src.clearcoatNormalMap, st).b : 0.0);

        const lodOf = (map) => {
            const z = float(map.image?.width ?? 4096), a = st.dFdx().mul(z), b = st.dFdy().mul(z);
            return THREE.log2(a.dot(a).max(b.dot(b)).max(1.0e-8)).mul(0.5);
        };

        if (S2 && S2.PORE && SM) {
            const PO = S2.PORE, lv = lodOf(src.aoMap).max(0.0);
            const coarse = texture(src.aoMap, st).level(lv.add(PO.UP).max(PO.LOD - lo(src.aoMap))).r;

            const pit = texture(src.aoMap, st).level(lv).r.div(coarse.max(0.05)).oneMinus().div(PO.CAV_AO[src?.userData?.set === 'BODY' ? 'BODY' : 'HEAD']), open = smoothstep(PO.OPEN[0], PO.OPEN[1], coarse);
            poreShade = pit.clamp(0.0, 1.0)
                .mul(open);
            if (K.MOTTLE.DEEP) { const GR = K.MOTTLE.DEEP.GRAIN; poreBoth = pit.div(pit.abs().add(coarse.oneMinus().mul(GR.SHADE[0]).add(GR.EVEN))).mul(smoothstep(GR.OPEN[0], GR.OPEN[1], coarse)); poreRound = coarse;
                if (src.userData?.set === 'BODY') poreBoth = (aoMS ? poreBoth.mul(smoothstep(GR.BODY[2], GR.BODY[1], aoMS.div(coarse.max(0.05)).sub(1.0).abs())) : poreBoth).mul(GR.BODY[0]); }
        }

        let lipFade = null;
        if (R5.T4) {
            const T4 = R5.T4;
            const pB = texture(src.emissiveMap, st).level(lodOf(src.emissiveMap).max(T4.LOD - lo(src.emissiveMap)));
            const aB = texture(src.aoMap, st).level(lodOf(src.aoMap).max(T4.LOD - lo(src.aoMap)));
            lipFade = smoothstep(T4.IN[0], T4.IN[1], pT.g).mul(smoothstep(0.0, T4.DRY, aT.g.sub(aB.g)));
            pT = vec4(pT.r, mix(pT.g, pT.g.min(pB.g), lipFade), pT.b, pT.a);
            melSoft = pB.r;
        }

        if (K.LOOK && K.LOOK.LIP && lut.lip) {
            const LL = K.LOOK.LIP;

            const wideT = texture(src.emissiveMap, st).level(lodOf(src.emissiveMap).max(LL.EDGE_LOD - lo(src.emissiveMap)));
            lipWide = wideT.g
                .add(THREE.mx_noise_float((opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry)
                    .mul(1000.0 / LL.EDGE_NOISE_MM)).mul(LL.EDGE_NOISE));
            const wideA = texture(src.aoMap, st).level(lodOf(src.aoMap).max(LL.EDGE_LOD - lo(src.aoMap)));
            lipInner = smoothstep(LL.INNER[0], LL.INNER[1],
                wideA.g.sub(aT.g));

            if (poreBoth && src.userData?.set !== 'BODY' && K.MOTTLE.DEEP) { const GR = K.MOTTLE.DEEP.GRAIN; poreBoth = poreBoth.mul(smoothstep(GR.FLAT[1], GR.FLAT[0], poreRound.div(wideA.r.max(0.05)).sub(1.0).abs().div(poreRound.oneMinus().mul(GR.SHADE[1]).add(1.0)))); }

            const cz = 0.5 * Math.pow(2, LL.COVER_LOD - lo(src.emissiveMap)) / (src.emissiveMap.image?.width ?? 4096);
            const cl = lodOf(src.emissiveMap).max(LL.COVER_LOD - lo(src.emissiveMap));
            const tapC = (dx, dy) => texture(src.emissiveMap, st.add(vec2(dx, dy))).level(cl), c4 = [tapC(cz, cz), tapC(-cz, cz), tapC(cz, -cz), tapC(-cz, -cz)];
            lipCode = c4[0].g.add(c4[1].g).add(c4[2].g).add(c4[3].g).mul(0.25);
            if (src.userData?.set !== 'BODY') melSoft = c4[0].r.add(c4[1].r).add(c4[2].r).add(c4[3].r).mul(0.125).add(wideT.r.mul(0.5));
        }
        pig = vec4(pT.rgb, aT.b);
        if (melSoft) melSoft = melSoft.sub(pT.r).clamp(-0.5 / 255.0, 0.5 / 255.0).mul(K.LOG_RANGE);

        let sB = sT.b;
        if (R5.T1) {
            const T1 = R5.T1;
            const rC = texture(src.thicknessMap, st).level(lodOf(src.thicknessMap).max(T1.LOD - lo(src.thicknessMap))).b.max(0.02);
            const rR = float(T1.PIVOT).mul(rC.div(T1.PIVOT).pow(T1.GAIN)).clamp(T1.MIN, T1.MAX);
            sB = mix(sB, sB.mul(rR.div(rC)).clamp(0.0, 1.0), aT.g.oneMinus());
        }

        if (lipFade) sB = mix(sB, sB.max(texture(src.thicknessMap, st).level(lodOf(src.thicknessMap).max(R5.T4.LOD - lo(src.thicknessMap))).b), lipFade);
        surf = vec4(sT.r, sT.g, sB, aT.g);
        if (lakeOut) {

            lakeOut = lakeOut.mul(smoothstep(K.EYE_CORNER.PACK[0], K.EYE_CORNER.PACK[1], float(0.5).sub(pig.r)).max(surf.a));
            pig = vec4(mix(pig.r, float(0.5), lakeOut), mix(pig.g, float(K.EYE_CORNER.AROUND ?? 0.5), lakeOut), pig.b, pig.a);
            surf = vec4(surf.r, surf.g, mix(surf.b, float(K.EYE_CORNER.ROUGH), lakeOut), surf.a.mul(lakeOut.oneMinus()));
            if (lakePocket) {

                const PO = K.EYE_CORNER.POCKET, code = (x) => 0.5 + Math.log2(x) / K.LOG_RANGE;
                const melCode = mix(float(code(PO.MEL[0])), float(code(PO.MEL[1])), smoothstep(PO.TONE[0], PO.TONE[1], U.melanin));
                pig = vec4(mix(pig.r, melCode, lakePocket), mix(pig.g, float(code(PO.BLOOD)), lakePocket), pig.b, pig.a);
                surf = vec4(surf.r, surf.g, mix(surf.b, float(PO.ROUGH), lakePocket),
                    mix(surf.a, float(PO.WET), smoothstep(0.0, 0.35, lakePocket)));
            }
        }
        if (K.RIM && eyeFront) {
            const M = K.RIM.MAP, code = (x) => 0.5 + Math.log2(x) / K.LOG_RANGE, k = eyeFront.mul(K.RIM.SHELF ? 1.0 : smoothstep(K.RIM.TONE[0], K.RIM.TONE[1], U.melanin)).mul(lakePocket ? lakePocket.oneMinus() : 1.0);
            pig = vec4(mix(pig.r, pig.r.max(code(M[0])), k), mix(pig.g, pig.g.min(code(M[1])), k), pig.b, pig.a);
            surf = vec4(surf.r, surf.g, surf.b, surf.a.mul(k.mul(M[2]).oneMinus()));
        }
        aux = vec4(aT.r, float(K.TISSUE_REF / K.TISSUE_MAX), 0.0, 0.0);

        if (lipContact559 && opts.geometry?.attributes?.mouthSock) {
            const seen = THREE.attribute('mouthSock', 'vec3').x.negate().clamp(0, 1);
            aux = vec4(aux.x.max(seen.mul(LIP_AO)), aux.yzw);
        }
        if (lakeHollow) {

            const old=lakeOut.mul(lakeHollow).mul(lakePocket.oneMinus()).mul(K.EYE_CORNER.AO).max(lakePocket.mul(K.EYE_CORNER.POCKET.AO ?? 0));
            const fl = old.max(lakeFill.mul(.305));
            aux = vec4(aux.r.max(fl), aux.g, aux.b, aux.a);
            if (aoMS) aoMS = aoMS.max(fl).max(lakeOut.mul(lakePocket.oneMinus()).mul(lakeOpen));
        }
        const nt = texture(src.normalMap, st);

        if (SM && S1.DIFF && mmUV) {
            const tmm = mmUV / (src.normalMap.image?.width ?? 4096);
            const nl0 = lodOf(src.normalMap);
            nDiff = S1.DIFF.MM.map((w) => nOf(texture(src.normalMap, st).level(nl0.max(Math.max(0.0, Math.log2(w / tmm))))));
        }

        let ntB = PK ? nOf(nt).mul(0.5).add(0.5) : nt;
        if (R5.T7 && mmUV) {
            const T7 = R5.T7;

            const PR = K.PORES, HD = src.userData.set === 'HEAD', LH = PR && HD && U.skinMaps?.meta?.landmarks?.HEAD, her = U.skinMaps?.meta?.sex !== 'M', slant = PR && PR.SLANT[her ? 'F' : 'M']; let tq = st.mul(mmUV / T7.TILE_MM), turn = (n) => n.xy;
            if (LH) { const c = PR.WIDER[her ? 'F' : 'M'], from = vec2(c[0] * mmUV / T7.TILE_MM, c[1] * mmUV / T7.TILE_MM), off = tq.sub(from); tq = from.add(off.mul(smoothstep(PR.WIDER.OVER[0] / T7.TILE_MM, PR.WIDER.OVER[1] / T7.TILE_MM, off.length()).mul(PR.WIDER.BY[1] - PR.WIDER.BY[0]).add(PR.WIDER.BY[0]))); }
            if (LH) { const c = PR.NECK[her ? 'F' : 'M'], neck = st.x.lessThan(c[0]).and(st.y.lessThan(c[1])); tq = tq.mul(mix(float(1.0), float(PR.NECK.BY), float(neck))); }
            if (LH) {
                const p = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0), side = p.x.mul(p.x).add(PR.MID * PR.MID).sqrt(), t = p.y.sub(LH.yb), over = t.add(t.mul(t).add(PR.LEVEL[1] * PR.LEVEL[1]).sqrt()).mul(0.5 * PR.LEVEL[0]);
                const lean = side.mul(slant).add(over).div(T7.TILE_MM), dx = p.x.div(side).mul(-0.85 * slant), up = t.div(t.mul(t).add(PR.LEVEL[1] * PR.LEVEL[1]).sqrt()).mul(0.5 * PR.LEVEL[0]).add(1.0 + 0.5 * PR.LEVEL[0]);
                const here = her ? st.x.greaterThan(PR.HERS[0]).and(st.x.lessThan(PR.HERS[1])).and(st.y.greaterThan(PR.HERS[2])).and(st.y.lessThan(PR.HERS[3])) : null;

                const inside = her ? float(here) : null;
                tq = her ? mix(tq, vec2(tq.y, tq.x.sub(lean)), inside) : vec2(tq.x, tq.y.add(lean));
                turn = her ? (n) => mix(n.xy, vec2(n.y.mul(up).negate(), n.x.negate().sub(n.y.mul(dx))), inside) : (n) => vec2(n.x.sub(n.y.mul(dx)), n.y.mul(up));
            }
            if (PR && U.seedOffset) tq = tq.add(U.seedOffset.xy.mul(0.0137));
            const mt4 = texture(microTile(), tq), mt = mt4.rgb.mul(2.0).sub(1.0);
            if (PR) {
                const far_ = smoothstep(PR.LEATHER.FROM[0], PR.LEATHER.FROM[1], fwidth((opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0)).length()), grows = surf.a.oneMinus().mul(smoothstep(PR.NONE.MEL[HD ? 'HEAD' : 'BODY'][0], PR.NONE.MEL[HD ? 'HEAD' : 'BODY'][1], pig.r)).mul(smoothstep(PR.NONE.LIP[0], PR.NONE.LIP[1], pig.g).oneMinus()).mul(HD && Z2 && Z2.lid ? smoothstep(PR.NONE.LID[0], PR.NONE.LID[1], Z2.lid).oneMinus() : float(1.0));
                leather = far_.mul(grows).mul(mix(HD && Z2 && Z2.forehead ? Z2.forehead.mul(PR.LEATHER.BY[1] - PR.LEATHER.BY[0]).add(PR.LEATHER.BY[0]) : float(PR.LEATHER.BY[0]), float(PR.LEATHER.BY[2]), smoothstep(PR.SHADE.TONE[0], PR.SHADE.TONE[1], U.melanin)).sub(1.0)).add(1.0);
                const W = PR.WHERE, z = (k) => Z2[k].mul(W[k]);
                poreAmp = HD && Z2 && Z2.saddle ? z('nose').add(z('forehead')).add(z('bridge')).add(z('saddle')).add(z('chin')).add(z('perioral')).add(z('temple')).add(z('eye')).add(z('ear')).add(z('underJaw')).add(W.all).max(0.1) : float(W.body);
                if (LH) poreAmp = poreAmp.mul(mix(float(1.0), float(PR.TOP[2]), smoothstep(PR.TOP[0], PR.TOP[1], (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).y.mul(1000.0).sub(LH.yb))));
                if (HD) poreAmp = ((bare) => byMakeup(m, bare, () => bare.mul(PR.MADE)))(poreAmp);
                if (LH) poreAmp = mix(poreAmp, float(W.body), smoothstep(PR.NECK.FROM[0], PR.NECK.FROM[1], (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).y.mul(1000.0).sub(LH.ey)));
                if (her) poreAmp = poreAmp.mul(PR.HER[0]);
                if (S1.AGE && U.skinAgeA) poreAmp = poreAmp.mul(U.skinAgeA.x.mul(PR.YEARS[1]).add(PR.YEARS[0]));
                if (LH && !her && Z2 && Z2.bridge && U.skinAgeA) poreAmp = poreAmp.mul(mix(float(1.0), mt4.a.mul(PR.SIDE.LIKE[0] / PR.SIDE.LIKE[1]).add(1.0 - PR.SIDE.LIKE[0]), Z2.nose.max(Z2.bridge).mul(smoothstep(PR.SIDE.AT[0], PR.SIDE.AT[1], (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).x.mul(1000.0).abs())).mul(smoothstep(PR.SIDE.YEARS[0], PR.SIDE.YEARS[1], U.skinAgeA.x))));
                poreGrows = grows;
                poreAmp = mix(mix(float(PR.NONE.LEFT[0]), float(PR.NONE.LEFT[1]), far_), poreAmp, grows);
                poreDot = mt4.a.sub(K.PORES.mean ?? 0.06);
            }
            const n1 = nOf(nt);

            const tS = S1 && S1.AGE && U.skinAgeA ? U.skinAgeA.x.mul(S1.AGE.TILE).add(1.0).mul(T7.STRENGTH) : float(T7.STRENGTH);
            ntB = vec3(n1.xy.add((poreAmp ? turn(mt).mul(S1.AGE && U.skinAgeA ? poreAmp.mul(U.skinAgeA.x.mul(PR.YEARS[2]).add(1.0)) : poreAmp).div(leather) : mt.xy).mul(tS)), n1.z.mul(poreGrows ? mt.z.max(0.2).mul(mix(float(K.PORES.NONE.LEFT[2]), float(1.0), poreGrows)) : mt.z.max(0.2))).normalize().mul(0.5).add(0.5);
            const ml = mt.length().min(1.0), ml2 = ml.mul(ml);
            microVar = ml2.oneMinus().mul(2.0).div(ml.mul(3.0).sub(ml2.mul(ml)).max(1.0e-4)).min(0.5)
                .mul(T7.STRENGTH * T7.STRENGTH);
            if (poreGrows) microVar = microVar.mul(mix(float(K.PORES.NONE.LEFT[3]), float(1.0), poreGrows));
        }
        if (lakePocket) ntB = mix(ntB.rgb, vec3(0.5, 0.5, 1.0), lakePocket.mul(0.92));

        if (R5.T2 && mmUV) {

            const T2 = SM && S1.CAVITY ? { ...R5.T2, ...S1.CAVITY } : R5.T2;
            const nl = lodOf(src.normalMap).max(T2.LOD_MIN);
            const d = THREE.exp2(nl).div(float(src.normalMap.image?.width ?? 4096));
            const at = (o) => nOf(texture(src.normalMap, st.add(o)).level(nl));
            const div = at(vec2(d, 0.0)).x.sub(at(vec2(d.negate(), 0.0)).x)
                .sub(at(vec2(0.0, d)).y.sub(at(vec2(0.0, d.negate())).y)).mul(0.5);
            const kap = div.negate().div(d.mul(mmUV));
            cavity = float(1.0).sub(smoothstep(T2.K[0], T2.K[1], kap).mul(1.0 - T2.CMIN)).pow(T2.POW);

            if (SM && S1.CAVITY && S1.CAVITY.CMIN_DEEP != null && S1.FUZZ_DEEP) {
                const cmin = mix(float(T2.CMIN), float(S1.CAVITY.CMIN_DEEP), smoothstep(S1.FUZZ_DEEP.KEY[0], S1.FUZZ_DEEP.KEY[1], U.melanin));
                cavity = float(1.0).sub(smoothstep(T2.K[0], T2.K[1], kap).mul(float(1.0).sub(cmin))).pow(T2.POW);
            }
        }

        if (SM && S1.WRINKLE && SM.WRINKLE && maskA && U.skinWrA) {
            const WR = S1.WRINKLE;
            const wr = texture(SM.WRINKLE, st);
            const wrD = PK ? aT.a : wr.b;
            const body = src.userData.set === 'BODY';
            const wgt = maskA.dot(body ? U.skinWrBodyA : U.skinWrA).add(maskB.dot(body ? U.skinWrBodyB : U.skinWrB)).clamp(0.0, 1.5);
            const nativeAmt = wgt.mul(smoothstep(0.0, WR.SOFT, wrD.sub(wgt.oneMinus().max(0.0).mul(WR.HOLD))));
            const n1 = ntB.rgb.mul(2.0).sub(1.0);
            let xy = n1.xy.div(n1.z.max(0.2));
            if (S1.AGE && src.clearcoatNormalMap) {
                const nm = nOf(texture(src.clearcoatNormalMap, st));
                const mxy = nm.xy.div(nm.z.max(0.2));
                xy = mxy.add(xy.sub(mxy).mul(leather ? U.skinAgeA.x.mul(S1.AGE.GAIN).add(1.0).mul(U.pores).mul(leather) : U.skinAgeA.x.mul(S1.AGE.GAIN).add(1.0).mul(U.pores)));
            }
            let amt = nativeAmt;
            let wxy = wr.rg.sub(0.5).mul(2.0 * WR.SLOPE).mul(nativeAmt);
            if(PK && src.userData.set==='HEAD' && U.browRest712) {
                const tile=browField712(U.skinMaps,SM.WRINKLE);
                if(tile) {
                    const {map,x,y,w,h}=tile;
                    const q=st.mul(4096.).sub(vec2(x,y)).div(vec2(4*w,4*h));

                    const uvEdge=q.min(q.oneMinus());
                    const local=smoothstep(0.,.055,uvEdge.x.min(uvEdge.y));
                    const patch=texture(map,q).mul(255.).sub(128.).div(127.);
                    const broad=patch.xy.mul(.020);
                    const arcs=patch.zw.mul(.17);
                    const p=(opts.geometry?.attributes?._restbase ? attribute('_restbase','vec3') : positionGeometry).mul(1000.);
                    const hy=p.y.sub(U.skinMaps.meta.landmarks.HEAD.yb);
                    const core=smoothstep(-10.2,-7.5,hy).mul(smoothstep(6.,10.,hy).oneMinus())
                        .mul(smoothstep(9.,13.,p.x.abs()).oneMinus());

                    const neutral=wgt.sub(maskA.y.mul(U.skinWrA.y.sub(U.browRest712))).clamp(0.,1.5);
                    const rest=neutral.mul(smoothstep(0.,WR.SOFT,wrD.sub(neutral.oneMinus().max(0.).mul(WR.HOLD))));
                    const pickup=arcs.sub(wr.rg.sub(.5).mul(2.*WR.SLOPE)).mul(nativeAmt.sub(rest)).mul(core);
                    wxy=wxy.add(broad.mul(nativeAmt).add(pickup).mul(local));
                }
            }

            const L = U.skinMaps.meta?.landmarks?.BODY;
            if (body && L && Number.isFinite(L.ny) && Number.isFinite(L.zf)) {
                const p = (opts.geometry?.attributes?._restbase ? attribute('_restbase','vec3') : positionGeometry).mul(1000.);

                const d = p.y.sub(L.ny).add(p.z.sub(L.zf).mul(.313)).sub(L.ny>1400 ? 49.97 : 45.56);
                const atRing = smoothstep(.35,19.,d.abs()).oneMinus().mul(smoothstep(63.,80.,p.x.abs()).oneMinus());
                const nw = U.skinWrBodyA.w;
                const neckAmt = nw.mul(smoothstep(0.,WR.SOFT,wrD.sub(nw.oneMinus().max(0.).mul(WR.HOLD))));
                amt = mix(nativeAmt,neckAmt,atRing);
                const coarse = texture(SM.WRINKLE,st).level(lodOf(SM.WRINKLE).max(1.)).rg.sub(.5).mul(2.*WR.SLOPE);
                wxy = wxy.add(coarse.mul(neckAmt.mul(.84).sub(nativeAmt)).mul(atRing));
            }

            if (own) wxy = ownRelief(m, U, wxy, st, maskA.z, (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).x.mul(1000.0));
            if (ownN) {
                const rest = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0);
                wxy = neckRelief(m, U, wxy, st, rest);
                if (body) wxy = bodyCrepe(m, U, wxy, st, rest);
            }
            xy = xy.add(wxy);
            ntB = vec3(xy, 1.0).normalize().mul(0.5).add(0.5);
            wrLine = wrD.mul(amt).clamp(0.0, 1.0);

            if(PK && (body || src.userData.set==='HEAD')){
                const neckZone=body ? maskA.w : maskB.z;
                const broad=texture(src.aoMap,st).level(lodOf(src.aoMap).max(body ? 2. : 4.)).a;
                const reduction=broad.sub(.12).max(0.).mul(.82).mul(amt).min(wrLine.mul(.69));
                wrLine=wrLine.sub(reduction.mul(neckZone));
            }
            if (cavity) cavity = cavity.mul(wrLine.mul(WR.CAV).oneMinus());

            if (nDiff) nDiff = nDiff.map((n) => vec3(n.xy.div(n.z.max(0.2)).add(wxy), 1.0).normalize());
        }

        let armMacro=null;
        if (PK && src.userData.set==='BODY' && U.skinMaps.uv==='9fd0462820303671' && src.clearcoatNormalMap) {
            const bind=(opts.geometry?.attributes?._restbase ? attribute('_restbase','vec3') : positionGeometry).mul(1000.);
            const pt=vec3(bind.x.abs(), bind.y, bind.z);
            const distance2=(a,b)=>{
                const v=b.sub(a), d=pt.sub(a);
                const r=d.sub(v.mul(d.dot(v).div(v.dot(v)).clamp(0.,1.)));
                return r.dot(r);
            };
            const u0=vec3(211.8,1310.2,12.5), u1=vec3(214.2,1308.9,.9);
            const u2=vec3(219.,1309.3,-10.), u3=vec3(230.,1317.7,-21.1);
            const mm=distance2(u0,u1).min(distance2(u1,u2)).min(distance2(u2,u3)).sqrt();
            const raw=nOf(texture(src.clearcoatNormalMap,st));
            const slope=n=>n.xy.div(n.z.max(.2));
            const envelope=smoothstep(2.5,10.,mm).oneMinus();

            const weight=envelope.mul(smoothstep(.10,.37,slope(raw).length()).mul(.31).add(.96));
            const curvWeight=envelope.mul(.89);
            surf=vec4(mix(surf.r,surf.r.min(.062),curvWeight),surf.gba);

            const level=lodOf(src.clearcoatNormalMap);
            const low=slope(nOf(texture(src.clearcoatNormalMap,st).level(level.max(2.42))));
            const correct=(n,bend)=>vec3(slope(n).sub(bend.sub(low).mul(weight)),1.).normalize();
            const adjust=n=>weight.greaterThan(0.).select(correct(n,slope(raw)),n);
            const code=ntB.rgb.mul(2.).sub(1.);
            ntB=weight.greaterThan(0.).select(correct(code,slope(raw)).mul(.5).add(.5),ntB.rgb);
            if(nDiff){
                const tmm=mmUV/(src.clearcoatNormalMap.image?.width ?? 2048);
                nDiff=nDiff.map((n,i)=>{
                    const width=Math.max(0.,Math.log2(S1.DIFF.MM[i]/tmm));
                    const band=nOf(texture(src.clearcoatNormalMap,st).level(level.max(width)));
                    return width>=2.42 ? n : weight.greaterThan(0.).select(correct(n,slope(band)),n);
                });
            }
            armMacro=adjust(raw);
        }
        if (nDiff) nDiff = nDiff.map((n) => normalMap(n.mul(0.5).add(0.5)));
        nDetail = normalMap(ntB);
        if (src.clearcoatNormalMap) {
            nMacro = normalMap(PK ? (armMacro || nOf(texture(src.clearcoatNormalMap, st))).mul(0.5).add(0.5) : texture(src.clearcoatNormalMap, st));
        }

        if (src.userData.set === 'BODY' && U.skinMaps?.meta?.sex !== 'M' && nMacro) {
            const less = m.userData.chestFold = THREE.uniform(0.0), rp = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0);
            const band = THREE.smoothstep(1094.0, 1108.0, rp.y).mul(THREE.smoothstep(1128.0, 1150.0, rp.y).oneMinus()).mul(THREE.smoothstep(22.0, 40.0, rp.x.abs())).mul(THREE.smoothstep(70.0, 95.0, rp.z)).mul(less);
            nDetail = mix(nDetail, nDetail.sub(nMacro).add(normalView).normalize(), band).normalize();
            nMacro = mix(nMacro, normalView, band).normalize();
        }

        if (K.LID_FOLD && opts.geometry?.attributes?._lidfold) {
            const fc = { eyeBlinkLeft: THREE.uniform(0.0), eyeBlinkRight: THREE.uniform(0.0) };
            m.userData.faceControls = Object.assign(m.userData.faceControls || {}, fc);
            const lf = attribute('_lidfold', 'vec2');
            const fold = lf.x.mul(fc.eyeBlinkLeft).add(lf.y.mul(fc.eyeBlinkRight)).clamp(0.0, 1.0).mul(K.LID_FOLD);

            const toward = K.LID_FOLD_PORES && nMacro ? nDetail.sub(nMacro).add(normalView).normalize() : normalView;
            nDetail = mix(nDetail, toward, fold).normalize();

            if (K.LID_FOLD_PORES && U.lidChart && PK && nMacro && src.userData.set === 'HEAD') {
                const {map,origins} = U.lidChart;
                m.userData.lidPocket={
                    eyeBlinkLeft:THREE.uniform(0),eyeBlinkRight:THREE.uniform(0)
                };
                const gazeFold=m.userData.gazeFold={
                    eyeBlinkLeft:THREE.uniform(0),eyeBlinkRight:THREE.uniform(0)
                };
                const p = st.mul(4096);
                const pL = p.sub(vec2(...origins[0]));
                const pR = p.sub(vec2(...origins[1]));
                const dist = v => v.x.sub(256).abs().max(v.y.sub(256).abs());
                const dL = dist(pL), dR = dist(pR);
                const useRight = dR.lessThan(dL);
                const keep=THREE.select(useRight,gazeFold.eyeBlinkRight,gazeFold.eyeBlinkLeft);
                const xy = THREE.select(useRight,pR.add(vec2(512,0)),pL);
                const uvLid = xy.div(vec2(1024,512));
                const pitch = lodOf(src.normalMap);
                const exact = nOf(texture(map,uvLid).level(pitch.max(0.0)));
                const coarse = nOf(texture(src.clearcoatNormalMap,st));
                const slope = n => n.xy.div(n.z.max(.2));
                let rest = slope(exact);
                if (S1?.AGE && U.skinAgeA && SM.WRINKLE && maskA && U.skinWrA)
                    rest = rest.add(rest.sub(slope(coarse)).mul(U.skinAgeA.x.mul(S1.AGE.GAIN)));
                const poresAndLines = slope(ntB.rgb.mul(2.).sub(1.)).sub(rest);

                const vertical=origins[0][0]===2240;
                const [a0,a1,a2,a3,a4]=vertical?[183.38,-37.87,44.12,17.13,7.56]:
                                                            [319.36,13.59,-42.54,-22.65,-13.21];
                const lidXY=THREE.select(useRight,pR,pL);
                const along=vertical?lidXY.y:lidXY.x;
                const across=vertical?lidXY.x:lidXY.y;
                const u=THREE.select(useRight,float(vertical?518.:544.).sub(along),along);
                const t=u.sub(312.).div(128.).clamp(-1.25,1.06);

                const lift=vertical?-10.5:4.75;
                const span=t.add(.12).div(.95);
                const dome=span.pow2().oneMinus().max(0.);
                const y=t.mul(a4).add(a3).mul(t).add(a2).mul(t).add(a1).mul(t).add(a0)
                    .add(dome.pow2().mul(lift));
                const dy=t.mul(4*a4).add(3*a3).mul(t).add(2*a2).mul(t).add(a1).div(128.)
                    .sub(span.mul(dome).mul(4*lift/(.95*128)));
                const axis=dy.mul(THREE.select(useRight,float(-1.),float(1.)));
                const dir=(vertical?vec2(-1.,axis.negate()):vec2(axis,1.)).normalize();
                const crossFold=across.sub(y).div(dy.pow2().add(1.).sqrt()).div(vertical?2.55:1.95);

                const end=smoothstep(vertical?378.:347.,vertical?430.:395.,u);
                const taper=smoothstep(161.,229.,u).mul(end.oneMinus());
                const line=crossFold.pow2().negate().exp().mul(taper).mul(keep);
                const turn=dir.mul(crossFold).mul(line).mul(.36);
                const relieved=normalMap(vec3(poresAndLines.add(turn),1.)
                    .normalize().mul(.5).add(.5));
                const window = smoothstep(220.,252.,dL.min(dR)).oneMinus()
                    .mul(smoothstep(2.,4.,pitch).oneMinus());
                const blend = window.mul(smoothstep(.04,.90,fold));
                nDetail = mix(nDetail,relieved,blend).normalize();
                nMacro = mix(nMacro,THREE.normalViewGeometry,blend).normalize();

                const stretched = blend.mul(smoothstep(.08,.58,surf.a).oneMinus());

                if (poreShade && S2?.PORE) {
                    const P = S2.PORE;
                    const lv = lodOf(src.aoMap).max(0.0);
                    const local = texture(src.aoMap,st).level(lv.add(1.)).r;
                    const current = texture(src.aoMap,st).level(lv).r;
                    const fine = current.div(local.max(.05)).oneMinus()
                        .div(P.CAV_AO.HEAD).clamp(0.,1.)
                        .mul(smoothstep(P.OPEN[0],P.OPEN[1],local));
                    const wRest = stretched.mul(smoothstep(.54,.78,local));
                    poreShade = mix(poreShade, fine, wRest);
                }

                foldContact=line.mul(window).mul(smoothstep(.08,.58,surf.a).oneMinus());
                const cavity=foldContact.mul(.09).oneMinus();
                const release = a => mix(a, a.max(.978), stretched.mul(smoothstep(.54,.78,a))).mul(cavity);
                aux = vec4(release(aux.r),aux.g,aux.b,aux.a);
                if (aoMS) aoMS = release(aoMS);
            }
            foldW = fold;
        }

        if (PK) {
            varMap = sT.a.mul(sT.a).mul(0.5);
        } else {
            const rl = nt.rgb.mul(2.0).sub(1.0).length().add(K.TOKSVIG_DEAD).min(1.0);
            const r2 = rl.mul(rl);
            varMap = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5);
        }

        if (S2 && S2.GLOSS && S2.GLOSS.VAR && SM) varMap = varMap.mul(S2.GLOSS.VAR).min(0.5);
        if (microVar) varMap = varMap.add(microVar);
    } else {
        pig = attribute('_pigment', 'vec4').clamp(0.0, 1.0);
        surf = attribute('_surface', 'vec4').clamp(0.0, 1.0);
        aux = attribute('_aux', 'vec4').clamp(0.0, 1.0);
    }
    if (lipContact559) {
        const parted=THREE.smoothstep(.0014,.0045,U.mouthAB.y).mul(U.mouthOn);
        const visible=THREE.smoothstep(.07,.82,lipContact559).mul(parted);
        const release=a=>mix(a,a.max(.94),visible.mul(.94));
        aux=vec4(release(aux.r),aux.g,aux.b,aux.a);
        if (aoMS) aoMS=release(aoMS);
    }
    if (tearWall && PK && m.userData.lidPocket) {

        const pocket = m.userData.lidPocket;
        const close=THREE.select(positionGeometry.x.greaterThan(0),pocket.eyeBlinkLeft,pocket.eyeBlinkRight);
        const visible=tearWall.mul(smoothstep(.018,.53,close).oneMinus());

        const through=visible.mul(.37);
        const scatter=x=>mix(x,x.max(.62),through);
        aux=vec4(scatter(aux.r),aux.g,aux.b,aux.a);
        if (aoMS) aoMS=scatter(aoMS);

        const cap=.5+Math.log2(3.8)/K.LOG_RANGE;
        pig=vec4(pig.r,mix(pig.g,pig.g.min(cap),visible.mul(.17)),pig.b,pig.a);
    }
    const dec = (e) => exp2(e.sub(0.5).mul(K.LOG_RANGE));

    const pmm = (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0);

    const fw = fwidth(pmm).length();
    const nail = PK && src?.userData?.set === 'BODY' && NAILS.AT[U.skinMaps.meta?.sex] ? nailsAt(U.skinMaps.meta.sex, U.melanin, pig, pmm, fw, U.nail?.plates) : null;
    if (nail) pig = nail.pig;

    const dry = surf.a.oneMinus();
    let lMel = float(0.0), lBlood = float(0.0), moleH = null, lMole = null, lSpot = null, moleMore = null;
    let zUn = null, stubble = null, film569 = null;
    let cloudStep = null;
    if (K.VARIATION !== false) {
        const SO = U.seedOffset;
        const M = K.MOTTLE;

        const fadeL = (i) => smoothstep(M.VOL_MM[i] * 5.0, M.VOL_MM[i] * 2.5, fw);
        const n0 = volNoise(pmm, SO, 0, M.VOL_MM[0]), n1 = volNoise(pmm, SO, 1, M.VOL_MM[1]);
        const n2 = volNoise(pmm, SO, 2, M.VOL_MM[2]);

        const amp = S1 && S1.AGE && U.skinAgeB ? U.mottle.mul(dry).mul(U.skinAgeB.z.mul(S1.AGE.MOTTLE).add(1.0)) : U.mottle.mul(dry);
        lBlood = n0.x.mul(M.BLOOD[0]).mul(fadeL(0)).add(n1.x.mul(M.BLOOD[1]).mul(fadeL(1))).add(n2.x.mul(M.BLOOD[2]))
            .mul(amp);
        lMel = n0.y.mul(M.MEL[0]).mul(fadeL(0)).add(n1.y.mul(M.MEL[1]).mul(fadeL(1))).add(n2.y.mul(M.MEL[2])).mul(amp);

        if (K.FOLD_MEL) lMel = lMel.add(smoothstep(0.80, 0.30, aux.r).mul(K.FOLD_MEL).mul(dry));

        const nf = volNoise(pmm, SO, 3, K.SPOT_FINE_MM);
        const edge = nf.z;
        const F = K.FRECKLE;
        const pW = pmm.add(n0.xyz.mul(F.WARP_MM));

        const drift = n2.w.mul(0.55).add(1.0).clamp(0.10, 2.0);
        const ballR = (F.R[1] - F.R[0]) / Math.log(F.R[1] / F.R[0]);

        const gF = F.D_CM2 * 0.01 * F.CELL ** 3 / (2.0 * ballR) / F.LAYERS;

        const fZone = S2 && S2.FRECKLE && Z2 && Z2.saddle ? pig.b.mul(Z2.saddle.mul(S2.FRECKLE.SADDLE[1] - S2.FRECKLE.SADDLE[0]).add(S2.FRECKLE.SADDLE[0])) : pig.b;
        const sown = sideOf ? U.freckles.mul(sideOf.mul(U.skinSides2.x).add(1.0)) : U.freckles;
        const gateF = sown.mul(fZone).mul(drift).mul(gF).mul(dry);
        let spot = float(0.0);
        for (let i = 0; i < F.LAYERS; i++) {
            const S = spotLayer(pW, SO, i, F.CELL, F.R, gateF, fw, edge, F.EDGE_MM);
            spot = spot.add(S.mask.mul(S.s.add(0.5)));
        }
        const L = F.LARGE;
        const ballL = (L.R[1] - L.R[0]) / Math.log(L.R[1] / L.R[0]);
        const gL = F.D_CM2 * L.SHARE * 0.01 * L.CELL ** 3 / (2.0 * ballL);
        const SL_ = spotLayer(pW, SO.add(vec3(131.0, 71.0, 37.0)), 0, L.CELL, L.R, sown.mul(fZone).mul(drift).mul(gL).mul(dry),
            fw, edge, F.EDGE_MM);
        spot = spot.add(SL_.mask.mul(SL_.s.mul(0.7).add(0.5)));
        spot = spot.clamp(0.0, 1.6).mul(nf.y.mul(0.18).add(n0.w.mul(0.16)).add(1.0));
        lSpot = spot.mul(F.MEL);
        lBlood = lBlood.add(spot.mul(F.BLOOD));

        const Mo = K.MOLE;
        const rBall = (Mo.R[1] - Mo.R[0]) / Math.log(Mo.R[1] / Mo.R[0]);
        const gM = 0.01 * Mo.CELL ** 3 / (2.0 * rBall) / Mo.AREA_CM2;
        const gateM = U.moles.mul(gM).mul(pig.b.mul(Mo.ZONE_GAIN).add(1.0)).mul(dry);
        const S = spotLayer(pmm.add(n0.xyz.mul(Mo.WARP_MM)), SO, 3, Mo.CELL, Mo.R, gateM, fw, edge.mul(0.3), Mo.EDGE_MM);
        const inner = smoothstep(S.R.mul(1.05), S.R.mul(0.55), S.d);
        const melM = mix(float(Mo.MEL[0]), float(Mo.MEL[1]), S.s);

        lMole = S.mask.mul(inner.mul(0.18).add(0.82)).mul(nf.y.mul(0.08).add(1.0)).mul(melM);
        lBlood = lBlood.add(S.mask.mul(S.s.mul(0.45).add(0.55)).mul(Mo.BLOOD));
        moleH = S.mask.mul(inner).mul(S.R).mul(Mo.H).mul(S.s.mul(0.8).add(0.4));

        if (S1 && S1.SPOT && maskA && U.skinAgeA) {
            const SP = S1.SPOT;
            const zone = (src?.userData?.set === 'BODY' ? maskA.x.add(maskA.y).add(maskA.z.mul(0.6))
                : maskA.x.add(maskA.z).add(maskB.x).add(maskB.w.mul(0.5))).clamp(0.0, 1.0);
            const ballS = (SP.R[1] - SP.R[0]) / Math.log(SP.R[1] / SP.R[0]);
            const gS = SP.D_CM2 * 0.01 * SP.CELL ** 3 / (2.0 * ballS);
            const Sp = spotLayer(pmm.add(n0.xyz.mul(SP.WARP_MM)), SO.add(vec3(57.0, 211.0, 89.0)), 1, SP.CELL, SP.R,
                U.skinAgeA.y.mul(zone).mul(gS).mul(dry), fw, edge, SP.EDGE_MM);
            lSpot = lSpot.add(Sp.mask.mul(Sp.s.mul(0.6).add(0.45)).mul(nf.y.mul(0.22).add(1.0)).mul(SP.MEL));
        }

        if (S1 && S1.VESSEL && maskB && U.skinAgeA) {
            const VS = S1.VESSEL;
            const vn = THREE.mx_noise_float(pmm.add(SO).div(VS.MM)).add(THREE.mx_noise_float(pmm.add(SO).div(VS.MM * 0.47).add(31.7)).mul(0.5));
            const vl = float(1.0).sub(smoothstep(0.0, VS.W, vn.abs())).mul(smoothstep(0.15, 0.6, n1.z))
                .mul(smoothstep(VS.FADE[1], VS.FADE[0], fw));

            lBlood = lBlood.add(vl.mul(VS.BLOOD).add(VS.FLUSH).mul(maskB.w).mul(U.skinAgeA.z).mul(dry));
        }

        if (S2 && Z2) {

            const fleck=n0.z.mul(.28).mul(fadeL(0)).add(n1.z.mul(.31).mul(fadeL(1))).add(n2.z.mul(.17));
            const cheekFilm=Z2.cheekTop.mul(.57).add(Z2.saddle.mul(.35)).add(Z2.cheek.mul(.42));
            const browFilm=Z2.forehead.mul(.75).add(Z2.centre.mul(.31));
            const noseFilm=Z2.nose.add(Z2.bridge).mul(.99);
            const reach=cheekFilm.max(noseFilm).max(browFilm).max(Z2.chin.mul(.43)).clamp();
            const age=U.skinAgeA?U.skinAgeA.x.mul(-.22).add(1.):float(1.);
            const oil=U.skinOil?smoothstep(.01,.74,U.skinOil).mul(1.31):float(1.);
            film569=reach.mul((K.PORES ? fleck.mul(K.PORES.FILM) : fleck).add(.96).clamp(.27,1.42)).mul(dry).mul(age).mul(oil).clamp();

            const exposed=Z2.saddle.max(Z2.cheek).max(Z2.forehead.mul(.76)).max(Z2.chin.mul(.44));
            const mature=U.skinAgeA?smoothstep(.25,.91,U.skinAgeA.x):float(0.);

            const calm=smoothstep(S2.ZONE.DEEP.KEY[0],S2.ZONE.DEEP.KEY[1],U.melanin).mul(-(S2.ZONE.DEEP.CALM ?? 0)).add(1.);
            const mask=exposed.mul(amp).mul(.82).mul(U.skinZones).mul(calm).clamp(.0,1.35);
            const colorMask=mask.mul(mature.mul(-.72).add(1.));
            const high=n0.y.mul(.028).mul(fadeL(0));
            const mid=n1.y.mul(.041).mul(fadeL(1));
            lMel=lMel.add(mask.mul(mature.mul(-.32).add(1.)).mul(mid.add(high).add(n2.y.mul(.024))));
            lBlood=lBlood.add(colorMask.mul(n0.x.mul(.088).mul(fadeL(0)).add(n1.x.mul(.09).mul(fadeL(1))).add(n2.x.mul(.11))));

            if (S2.ZONE.UNEVEN) zUn = n1.x.mul(S2.ZONE.UNEVEN[0]).mul(fadeL(1)).add(n2.x.mul(S2.ZONE.UNEVEN[1]));
            if (S2.MARK) {
                const MK = S2.MARK;
                const rB = (MK.R[1] - MK.R[0]) / Math.log(MK.R[1] / MK.R[0]);
                const gK = MK.D_CM2 * 0.01 * MK.CELL ** 3 / (2.0 * rB) / 15.0;
                const Mk = spotLayer(pmm.add(n0.xyz.mul(0.06)), SO.add(vec3(19.0, 83.0, 147.0)), 2, MK.CELL, MK.R,
                    U.skinDeep && Z2.years ? U.moles.mul(gK).mul(pig.b.mul(1.5).add(0.5)).mul(dry).mul(Z2.years.mul(U.skinDeep.z).add(1.0)) : U.moles.mul(gK).mul(pig.b.mul(1.5).add(0.5)).mul(dry), fw, edge.mul(0.5), MK.EDGE_MM);
                lSpot = lSpot.add(Mk.mask.mul(mix(float(MK.MEL[0]), float(MK.MEL[1]), Mk.s)));
            }
            if (S2.BEARD && S2.BEARD.DOT && U.skinBeard && Z2.beard) {

                const BD = S2.BEARD.DOT;
                const dens = mix(float(S2.BEARD.DENSE), float(1.0), Z2.chin.max(Z2.perioral).max(Z2.underJaw))
                    .mul(U.skinBeard.clamp(0.0, 1.0)).mul(0.95);
                let acc = float(0.0), halo = float(0.0);
                for (let i = 0; i < BD.LAYERS; i++) {
                    const D = spotLayer(pmm, SO.add(vec3(211.0 + 17.0 * i, 5.0, 61.0)), i, BD.CELL, BD.R, dens, fw, edge.mul(0.2), 0.03);
                    acc = acc.add(D.mask);
                    halo = halo.add(smoothstep(D.R.mul(BD.HALO[0]), D.R.mul(0.6), D.d).mul(D.g));
                }
                const hr = BD.R[1] * BD.HALO[0];
                stubble = vec2(acc.clamp(0.0, 1.0), halo.clamp(0.0, 1.0).mul(smoothstep(hr * 2.5, hr * 0.8, fw)));
            }
        }

        if (U.skinCloud && K.SPOT_LAW) {
            const cloud = lMel, YE = K.MOTTLE.DEEP?.YEARS; lMel = cloud.mul(U.skinCloud.x); cloudStep = cloud.mul(U.skinCloud.y);
            if (YE && U.skinDeep && Z2 && Z2.years) cloudStep = cloudStep.add(smoothstep(YE.EDGE[0], YE.EDGE[1], Z2.years.add(n2.z.mul(0.16)).add(n1.w.mul(0.06))).mul(dry).mul(U.skinDeep.y));
        }
    }

    if (wrLine) {
        lMel = lMel.add(wrLine.mul(S1.WRINKLE.MEL).mul(dry));
        lBlood = lBlood.add(wrLine.mul(S1.WRINKLE.BLOOD).mul(dry));
    }
    if (S1 && S1.AGE && maskA && U.skinAgeA && src?.userData?.set !== 'BODY') {
        const ue = (underSoft || maskA.w).mul(U.skinAgeA.w).mul(dry);
        lMel = lMel.add(ue.mul(S1.AGE.UNDER_MEL));
        lBlood = lBlood.add(ue.mul(S1.AGE.UNDER_BLOOD));
    }

    let coolW = null, beardW = null, beardZ = null, flushY = null;
    if (S2 && Z2 && Z2.cheek) {
        const ZK = S2.ZONE, UK = S2.UNDER, BK = S2.BEARD;
        const deep = smoothstep(ZK.DEEP.KEY[0], ZK.DEEP.KEY[1], U.melanin);
        const skinOnly = dry.mul(float(1.0).sub(smoothstep(3.0, 3.4, pig.g.sub(0.5).mul(K.LOG_RANGE))));
        const life = U.skinZones.mul(skinOnly).mul(deep.mul(-(ZK.DEEP.CALM ?? 0)).add(1.0));
        if (ZK.DEEP.MAP != null) lMel = lMel.sub(pig.r.sub(0.5).mul(K.LOG_RANGE).sub(ZK.DEEP.MAP).clamp(0.0, 0.5).mul(deep.mul(ZK.DEEP.CALM ?? 0)).mul(Z2.tired).mul(skinOnly));
        if (U.skinCloud && Z2.scalp && K.MOTTLE.DEEP) {
            const MD = K.MOTTLE.DEEP, here = pig.r.sub(0.5).mul(K.LOG_RANGE), SC = MD.SCALP, on = skinOnly.mul(U.skinCloud.z);
            lMel = lMel.add(mix(float(SC.LOG[0]), float(SC.LOG[1]), Z2.scalp).sub(here).clamp(-SC.STEP, SC.STEP).mul(Z2.overBrows).mul(on)).sub(here.sub(MD.FOLD[0]).clamp(0.0, 0.3).mul(Z2.foldSide).mul(on).mul(MD.FOLD[1]));
        }
        const brown = ZK.FLUSH ? smoothstep(ZK.FLUSH.KEY[0], ZK.FLUSH.KEY[1], U.melanin).toVar() : null, SF = Z2.blush ? ZK.FLUSH.SOFT : null;
        let flush = brown ? brown.mul(-ZK.FLUSH.LESS).add(1.0).mul(ZK.BLOOD.cheek) : float(ZK.BLOOD.cheek);
        if (SF) flush = flush.mul(mix(float(SF.BLOOD), float(1.0), brown));
        const cheekBoth = SF ? mix(Z2.blush, Z2.cheek, brown).toVar() : Z2.cheek, cheekW = sideOf ? cheekBoth.mul(sideOf.mul(U.skinSides.x).add(1.0)).toVar() : cheekBoth;
        if (sideOf) {
            const sun = Z2.years.max(Z2.temple.mul(0.8)).add(Z2.forehead.mul(0.25)).mul(sideOf).mul(U.skinSides.w).mul(skinOnly).mul(U.skinZones);
            if (cloudStep) cloudStep = cloudStep.add(sun); else lMel = lMel.add(sun);
        }
        if (SF) flushY = cheekW.mul(brown.oneMinus()).mul(life);
        const warm = cheekW.mul(flush).add(Z2.nose.mul(ZK.BLOOD.nose)).add(Z2.bridge.mul(ZK.BLOOD.bridge))
            .add(Z2.chin.mul(ZK.BLOOD.chin)).add(Z2.ear.mul(ZK.BLOOD.ear));
        const un = zUn ? zUn.mul(cheekW.add(Z2.nose).add(Z2.chin).clamp(0.0, 1.0)) : float(0.0);
        lBlood = lBlood.add(warm.add(un).mul(deep.mul(-ZK.DEEP.BLOOD).add(1.0))
            .add(Z2.forehead.mul(ZK.BLOOD.forehead)).add(Z2.temple.mul(ZK.BLOOD.temple)).mul(life));
        const rimNow = U.skinCloud && Z2.rimOf ? Z2.rimOf(U.skinCloud.w) : Z2.rim;
        lMel = lMel.add(Z2.forehead.mul(ZK.MEL.forehead).add(Z2.centre.mul(ZK.DEEP.MEL.centre).add(rimNow.mul(ZK.DEEP.MEL.rim))
            .add(Z2.perioral.max(Z2.chin).mul(ZK.DEEP.MEL.perioral)).mul(deep)).mul(life));
        if (UK && U.skinUnder) {

            const under = (underSoft || float(0.0));
            const pigm = smoothstep(UK.MEL_KEY[0], UK.MEL_KEY[1], U.melanin);
            const k = U.skinUnder.mul(skinOnly);
            const wetNear = TEX ? smoothstep(0.02, 0.22, texture(src.aoMap, uv()).level(5.0 - lo(src.aoMap)).g.sub(surf.a)).mul(Z2.eye)
                .mul(Z2.lowerLid) : float(0.0);

            const kd = deep.mul(-(UK.DEEP_OFF ?? 0.0)).add(1.0);
            lBlood = lBlood.add(under.mul(UK.BLOOD).mul(kd).add(Z2.lid.mul(UK.LID[0])).add(wetNear.mul(UK.RIM[0])).add(Z2.innerEye.mul(UK.INNER[0])).mul(k));
            lMel = lMel.add(under.mul(pigm.mul(UK.MEL).add(UK.MEL0)).mul(kd).add(Z2.lid.mul(UK.LID[1]).add(wetNear.mul(UK.RIM[1]))
                .add(Z2.innerEye.mul(UK.INNER[1])).mul(deep.mul(-0.6).add(1.0))).mul(k));
            coolW = under.max(Z2.temple.mul(UK.TEMPLE)).max(Z2.lid.mul(UK.LID_COOL ?? 0.0)).mul(k).mul(pigm.oneMinus());
        }
        if (BK && U.skinBeard) {
            beardZ = Z2.beard.mul(skinOnly);
            beardW = beardZ.mul(U.skinBeard);
            lBlood = lBlood.add(beardW.mul(Z2.chin.max(Z2.perioral)).mul(BK.CHIN_BLOOD));
        }
    }
    if (melSoft && U.skinCloud) lMel = lMel.add((Z2 && Z2.overBrows ? melSoft.mul(Z2.overBrows.oneMinus()) : melSoft).mul(dry).mul(U.skinCloud.z));
    let fMel = U.melanin.mul(dec(pig.r)).mul(exp2(lMel));

    if (opts.browUnderlay && opts.browUnderlay.zone && opts.browUnderlay.map) {
        const zr = opts.browUnderlay.rect;
        const zq = uv().sub(vec2(zr[0], zr[1])).div(vec2(zr[2], zr[3]));
        const zin = THREE.step(0.0, zq.x).mul(THREE.step(zq.x, 1.0)).mul(THREE.step(0.0, zq.y)).mul(THREE.step(zq.y, 1.0));
        fMel = fMel.mul(mix(float(1.0), texture(opts.browUnderlay.map, zq).g, zin));
    }

    if (lMole) {
        const own = fMel;
        fMel = own.mul(exp2(lMole)).min(own.max(K.MOLE.MEL_CAP ?? 1.0));
        if (K.SPOT_LAW) moleMore = lMole.mul(1.0 / 2.4).pow2().mul(K.SPOT_LAW.MOLE).sub(fMel.sub(own)).max(0.0);
    }

    let mouthMask = float(0.0), lipNear = float(0.0), mucosaMask = float(0.0);
    let mucosaPig = mucosaMask;
    let lipBand = null, lipCorner = null, lipRoll = null, wallDeep = null;
    let lipContact = null, wallSideAO = null;
    if (K.MOUTH) {
        const dC = THREE.positionWorld.sub(U.mouthC);
        const vAx = U.mouthN.cross(U.mouthU);
        const dv = dC.dot(vAx);
        const mouthWet = smoothstep(K.MOUTH.WET_MASK[0], K.MOUTH.WET_MASK[1], surf.a)
            .mul(smoothstep(K.MOUTH.NEAR_M[0], K.MOUTH.NEAR_M[1], dC.length()))
            .mul(float(1.0).sub(smoothstep(K.MOUTH.ABOVE_M[0], K.MOUTH.ABOVE_M[1], dv))).mul(U.mouthOn);
        lipNear = smoothstep(0.03, 0.10, surf.a).mul(smoothstep(0.042, 0.036, dC.length())).mul(U.mouthOn);

        const behind = float(1.0).sub(smoothstep(K.MOUTH.SIDE_M[0], K.MOUTH.SIDE_M[1], dC.dot(U.mouthN)));
        const facingIn = float(1.0).sub(smoothstep(0.05, 0.45, THREE.normalWorld.normalize().dot(U.mouthN)));
        const across = dC.dot(U.mouthU).abs().div(U.mouthAB.x.max(1.0e-4));
        const within = float(1.0).sub(smoothstep(0.85, 1.05, across));

        const nW = THREE.normalWorld.normalize();
        const toC = dC.negate().normalize();
        const toAx = U.mouthN.mul(dC.dot(U.mouthN)).sub(dC);
        const faceIn = THREE.max(nW.dot(toC), nW.dot(toAx.div(toAx.length().max(1.0e-4))));

        const dU = dC.dot(U.mouthU).abs();
        const req = float(0.005).add(dv.abs().sub(U.mouthAB.y).max(0.0).mul(0.5))
            .add(dU.sub(U.mouthAB.x).max(0.0).mul(3.0));
        const withinDeep = float(1.0).sub(smoothstep(1.25, 1.6, dU.div(U.mouthAB.x.max(0.020))));
        const deep = withinDeep.mul(smoothstep(0.0, 0.25, faceIn))
            .mul(float(1.0).sub(smoothstep(req.negate(), req.negate().add(0.002), dC.dot(U.mouthN))))
            .mul(smoothstep(K.MOUTH.NEAR_M[0], K.MOUTH.NEAR_M[1], dC.length()))
            .mul(float(1.0).sub(smoothstep(K.MOUTH.DEEP_ABOVE_M[0], K.MOUTH.DEEP_ABOVE_M[1], dv)))
            .mul(float(1.0).sub(smoothstep(K.MOUTH.DEEP_BELOW_M[0], K.MOUTH.DEEP_BELOW_M[1], dv.negate()))).mul(U.mouthOn);

        const inside = own ? byAge(m, deep, () => deep.mul(smoothstep(own.L.luy + 9.5, own.L.luy + 12.0, pmm.y).oneMinus())) : deep;
        mouthMask = THREE.max(THREE.max(mouthWet, inside), lipNear.mul(behind).mul(facingIn).mul(within));

        const toward = THREE.normalWorld.normalize().dot(vAx).mul(dv.sign().negate());
        const facing = smoothstep(0.25, 0.6, toward);
        const nearV = float(1.0).sub(smoothstep(U.mouthAB.y.add(0.002), U.mouthAB.y.add(0.005), dv.abs()));
        lipRoll = lipNear.mul(facing).mul(nearV).mul(within);
        mucosaMask = THREE.max(mouthMask, lipRoll);

        const gateRoll = !!(K.LOOK && K.LOOK.LIP && lut.lip && K.MOUTH.ROLL_SPEC_OPEN_M);
        mucosaPig = gateRoll
            ? THREE.max(mouthMask, lipRoll.mul(smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], U.mouthAB.y)))
            : mucosaMask;

        if (K.MOUTH.CONTACT_AO && K.MOUTH.ROLL_SPEC_OPEN_M) {
            const hereH = U.mouthAB.y.mul(sqrt(float(1.0).sub(across.mul(across)).max(0.0)));
            lipContact = lipNear.mul(smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], hereH))
                .mul(float(1.0).sub(smoothstep(K.MOUTH.CONTACT_M[0], K.MOUTH.CONTACT_M[1], dv.abs().sub(hereH))));
        }

        if (opts.geometry?.attributes?._lip) {
            const two = opts.geometry.attributes._lip.itemSize >= 2;
            const la = rimWeight ? THREE.attribute('_lip','vec3').xy : two ? THREE.attribute('_lip', 'vec2') : null;
            lipBand = (two ? la.x : THREE.attribute('_lip', 'float')).clamp(0.0, 1.0).mul(U.mouthOn);
            if (two && K.MOUTH.CORNER) lipCorner = la.y.clamp(0.0, 1.0).mul(U.mouthOn);
            mucosaMask = THREE.max(mucosaMask, lipBand);
            mucosaPig = gateRoll ? THREE.max(mucosaPig, lipBand) : mucosaMask;

            mouthMask = THREE.max(mouthMask, lipBand.mul(behind).mul(facingIn).mul(float(1.0).sub(within)));

            if (K.MOUTH.ROLL_SPEC_OPEN_M) {
                const openB = smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], U.mouthAB.y);
                mouthMask = THREE.max(mouthMask, lipBand.mul(float(1.0).sub(openB)));
            }
        }
        fMel = fMel.mul(mix(float(1.0), float(K.MOUTH.INNER_MEL), mucosaPig));
        if (lipCorner) fMel = fMel.mul(mix(float(1.0), float(K.MOUTH.CORNER.mel), lipCorner));

        if (opts.geometry?.attributes?.mouthSock) {
            const sock = (rimWeight ? THREE.attribute('mouthSock',lipContact559?'vec3':'vec2').x : THREE.attribute('mouthSock','float')).max(0.0).mul(U.mouthOn);
            mouthMask = THREE.max(mouthMask, sock);

            if (K.MOUTH.WALL_DEEP != null) {
                const depth = dC.dot(U.mouthN).negate();
                let wd = smoothstep(K.MOUTH.WALL_DEEP_M[0], K.MOUTH.WALL_DEEP_M[1], depth);

                if (K.MOUTH.WALL_SIDE) {
                    const ws = smoothstep(K.MOUTH.WALL_SIDE[0], K.MOUTH.WALL_SIDE[1], across);
                    wd = wd.max(ws);
                    if (K.MOUTH.WALL_SIDE_AO != null) wallSideAO = mix(float(1.0), float(K.MOUTH.WALL_SIDE_AO), ws.mul(sock));
                }
                wallDeep = mix(float(1.0), float(K.MOUTH.WALL_DEEP), wd.mul(sock));
            }
        }
    }

    const bZone = pig.g.sub(0.5).mul(K.LOG_RANGE);
    const notLip = R5.T5 ? float(1.0).sub(smoothstep(R5.T5.LIP_B[0], R5.T5.LIP_B[1], bZone))
        : float(1.0).sub(smoothstep(3.0, 3.4, bZone));
    if (R5.T5) {
        const T5 = R5.T5;
        const body = src?.userData?.set === 'BODY';
        const ref = body ? T5.REF.BODY : T5.REF.HEAD, cap = body ? T5.CAP.BODY : T5.CAP.HEAD;

        const thG = SM && S1.THIN_LOD && src.thicknessMap ? texture(src.thicknessMap, uv()).level(S1.THIN_LOD - lo(src.thicknessMap)).g : surf.g;
        const thin = float(1.0).sub(smoothstep(T5.THIN_MM[0], T5.THIN_MM[1], thG.mul(K.THICK_MAX)));
        lBlood = lBlood.add(bZone.sub(ref).clamp(0.0, cap).mul(T5.GAIN).add(thin.mul(T5.THIN)).mul(dry).mul(notLip));
    }
    let fBlood = U.blood.mul(dec(pig.g)).mul(U.flush.add(1.0)).mul(exp2(lBlood))
        .mul(mix(float(1.0), float(K.MOUTH ? K.MOUTH.MUCOSA_BLOOD : 1.0), mucosaPig));
    if (lipCorner) fBlood = fBlood.mul(mix(float(1.0), float(K.MOUTH.CORNER.blood), lipCorner));

    const LL = K.LOOK && K.LOOK.LIP && lut.lip && src?.userData?.set !== 'BODY' ? K.LOOK.LIP : null;
    let lipCover = null, lipT = null;
    if (LL) {
        const cS = LL.CODE[0], cF = LL.CODE[1];
        const dryish = float(1.0).sub(smoothstep(0.3, 0.6, surf.a));
        const tS = pig.g.sub(cS).div(cF - cS).clamp(0.0, 1.0);
        const tW = (lipWide || pig.g).sub(cS).div(cF - cS).clamp(0.0, 1.0);
        lipT = tS.mul(smoothstep(LL.WIDE[0], LL.WIDE[1], tW)).mul(dryish);
        const near = smoothstep(0.02, 0.08, tS.max(tW)).mul(dryish);
        const inner = lipInner || float(0.0);

        const up = U.lip ? U.lip.oneMinus().mul(-LL.LEVEL).add(Math.log2(LL.BLOOD / LL.SKIN_BLOOD))
            : float(Math.log2(LL.BLOOD / LL.SKIN_BLOOD));
        fBlood = fBlood.mul(exp2(pig.g.sub(cS).max(0.0).mul(-K.LOG_RANGE).mul(near)))
            .mul(exp2(lipT.mul(up.add(inner.mul(Math.log2(LL.INNER_BLOOD))))));

        if (S1 && S1.AGE && U.skinAgeB) fBlood = fBlood.mul(exp2(lipT.mul(U.skinAgeB.x).mul(S1.AGE.LIP_BLOOD)));

        const byKey = mix(float(LL.MEL[2]), float(LL.MEL[3]), smoothstep(LL.MEL[0], LL.MEL[1], U.melanin));
        const share = U.lipMel ? THREE.select(U.lipMel.lessThan(0.0), byKey, U.lipMel) : byKey;
        const dip = dec(pig.r).div(LL.SKIN_MEL).clamp(0.3, 1.0);
        fMel = fMel.mul(mix(float(1.0), dip.reciprocal(), near))
            .mul(mix(float(1.0), share.mul(mix(float(1.0), float(LL.INNER_MEL), inner)), lipT));

        if (S2 && S2.LIP && Z2 && Z2.lipGrad) {
            const LP = S2.LIP, grad = Z2.lipGrad, line = grad.mul(grad).mul(grad).mul(grad);

            const lk = lipT.mul(mix(float(1.0), float(LP.DEEP), smoothstep(S2.ZONE.DEEP.KEY[0], S2.ZONE.DEEP.KEY[1], U.melanin)))
                .mul(U.lip && LP.LEVEL ? smoothstep(LP.LEVEL[0], LP.LEVEL[1], U.lip) : float(1.0));
            fBlood = fBlood.mul(exp2(lk.mul(grad.mul(LP.GRAD_BLOOD).add(grad.oneMinus().mul(LP.OUTER)).add(Z2.upper.mul(LP.UPPER[0]))
                .add(line.mul(LP.LINE[0])).add(LP.BASE))));
            fMel = fMel.mul(exp2(lk.mul(grad.mul(LP.GRAD_MEL).add(Z2.upper.mul(LP.UPPER[1])).add(line.mul(LP.LINE[1])))));
        }

        if (U.lipstickAmount) {
            lipCover = smoothstep(LL.COVER[0], LL.COVER[1], lipCode || pig.g).mul(dryish);
            if (lipBand) lipCover = lipCover.mul(lipBand.oneMinus());
        }
    }
    const uMel = sqrt(fMel.div(K.MEL_MAX).clamp(0.0, 1.0));
    const vBlood = sqrt(fBlood.div(K.BLOOD_MAX).clamp(0.0, 1.0));
    let alb = texture(lut.albedo, vec2(uMel, vBlood)).rgb;
    if (lakePocket && K.EYE_CORNER.POCKET.DARK) alb = alb.mul(mix(vec3(1.0), vec3(...K.EYE_CORNER.POCKET.DARK), lakePocket.mul(THREE.float(1))));
    if (K.LOOK && K.LOOK.DARK_YELLOW && lut.lip) {
        const DY = K.LOOK.DARK_YELLOW;
        const yl = fMel.sub(DY.FROM).mul(DY.PER).clamp(0.0, DY.MOST);
        const SF = flushY ? S2.ZONE.FLUSH.SOFT : null;
        alb = alb.mul(THREE.exp(vec3(...DY.K).mul(SF ? yl.add(flushY.mul(fBlood).mul(SF.YELLOW).min(SF.MOST)) : yl).negate()));
    }
    if (nail) alb = alb.mul(mix(vec3(1.0), vec3(...NAILS.MOON), nail.moon)).mul(mix(vec3(1.0), vec3(...NAILS.EDGE), nail.edge.mul(nail.on)));
    if (nail) { alb = alb.mul(mix(vec3(1.0), vec3(...FOLD.SHADE), nail.groove)).mul(mix(vec3(1.0), vec3(...FOLD.ROOT), nail.dusk)); alb = mix(alb, mix(alb.mul(vec3(1.14, 1.24, 1.30)), vec3(0.64, 0.55, 0.45), 0.06), nail.dry); }

    if (lipT && lut.lip) alb = mix(alb, texture(lut.lip, vec2(uMel, vBlood)).rgb, lipT);
    if (lSpot) {
        const SL = K.SPOT_LAW, step = exp2(lSpot).sub(1.0), more = fMel.min(SL.CAP).mul(cloudStep ? step.add(cloudStep) : step);
        alb = alb.mul(THREE.exp(vec3(...SL.K).mul(moleMore ? more.add(moleMore) : more).negate()));
    }

    {
        const recLip = src?.userData?.identity?.lip;
        if (U.lip && U.lip.byCaller !== true && typeof recLip === 'number' && Number.isFinite(recLip)) U.lip.value = recLip;
    }
    if (K.LIP && !(K.LOOK && K.LOOK.LIP && lut.lip)) {
        const LZ = R5.T4 ? R5.T4.ZONE : K.LIP.ZONE;
        const LT = R5.T4 && R5.T4.TINT ? R5.T4.TINT : K.LIP.TINT;
        const lipZone = smoothstep(LZ[0], LZ[1], pig.g);
        alb = alb.mul(mix(vec3(1.0), vec3(...LT), U.lip ? lipZone.mul(U.lip) : lipZone));
    }
    if (lipCover) alb = mix(alb, U.lipstick, lipCover.mul(U.lipstickAmount));
    let asLit = lipCover ? lipCover.mul(U.lipstickAmount) : float(0.0);

    if (lipT && S2 && S2.ZONE && S2.ZONE.FLUSH) asLit = asLit.max(lipT.mul(smoothstep(S2.ZONE.FLUSH.KEY[0], S2.ZONE.FLUSH.KEY[1], U.melanin).oneMinus()));

    if (deepT && K.VEIN) {
        const vg = smoothstep(K.VEIN.MEL[1], K.VEIN.MEL[0], fMel).mul(dry);

        const vS = S1 && S1.AGE && U.skinAgeB ? U.vein.mul(U.skinAgeB.y.mul(S1.AGE.VEIN).add(1.0)) : U.vein;
        alb = alb.mul(mix(vec3(1.0), vec3(...K.VEIN.TINT), deepT.r.mul(vS).mul(vg).clamp(0.0, 1.0)));
    }

    let browW = deepT ? deepT.b : null, browDull = null;
    if (opts.browUnderlay && opts.browUnderlay.map) {
        const bu = opts.browUnderlay, r = bu.rect;
        bu.map.colorSpace = THREE.NoColorSpace;
        bu.map.anisotropy = K.ANISOTROPY;
        const q = uv().sub(vec2(r[0], r[1])).div(vec2(r[2], r[3]));
        const inRect = THREE.step(0.0, q.x).mul(THREE.step(q.x, 1.0)).mul(THREE.step(0.0, q.y)).mul(THREE.step(q.y, 1.0));
        browW = (bu.lines ? texture(bu.map, q).bias(-1.0) : texture(bu.map, q)).r.mul(inRect);
        if (bu.lashRect) {
            const [u,v,w,h] = bu.lashRect;
            const coord = uv().sub(vec2(u,v)).div(vec2(w,h));
            const rootField = texture(bu.map, coord);
            const rootShade = rootField.b;
            alb = mix(alb, alb.mul(U.lashRoot || vec3(.19,.13,.12)), rootShade.mul(THREE.float(.88)));

            const lids = m.userData.lidPocket;
            if (bu.lashPocket && lids && Z2?.pocketLeft) {
                const closure = THREE.mix(lids.eyeBlinkRight,lids.eyeBlinkLeft,Z2.pocketLeft);
                const support = rootField.a.mul(smoothstep(.58,.99,closure)).mul(.43);
                alb = alb.mul(support.oneMinus());
            }
        }
    }
    if (browW && K.BROW) {

        const lines = !!opts.browUnderlay?.lines && !!U.browMid, mid = lines ? smoothstep(0.14, 0.42, fw).mul(THREE.step(0.001, U.browMid.w)) : null;
        const browAll = lines ? mix(U.brow, THREE.max(U.brow, U.browMid.w), mid) : U.brow, browS = sideOf ? browAll.mul(sideOf.mul(U.skinSides2.y).add(1.0)) : browAll, browC = lines ? mix(U.browHair, U.browMid.xyz, mid) : U.browHair;
        let bw = browW.mul(browS).mul(dry).clamp(0.0, 1.0);
        const GB = S2 && S2.GLOSS && S2.GLOSS.BROW;
        if (GB) browDull = browW.mul(dry).clamp(0.0, 1.0).mul(smoothstep(GB.KEY[0], GB.KEY[1], U.melanin)).mul(GB.LESS);
        if (K.BROW.STREAK && !lines) {
            const [sl, sp] = K.BROW.STREAK_MM;

            const ax = pmm.x.abs();

            let hu,hv;
            if (opts.browUnderlay?.map) {

                const run=[18,24,33,44,49,55];
                const slope=[64,42,22,7,-4,-27].map(deg=>Math.tan(deg*Math.PI/180));
                let rise=ax.sub(run[0]).mul(slope[0]);
                let p=ax.sub(run[0]).max(0.).pow2();
                for(let i=1;i<run.length;i++){
                    const q=ax.sub(run[i]).max(0.).pow2();
                    rise=rise.add(p.sub(q).mul((slope[i]-slope[i-1])/(2*(run[i]-run[i-1]))));
                    p=q;
                }
                hu=ax; hv=pmm.y.sub(rise);
            } else {
                const th = mix(float(K.BROW.FAN[0]), float(K.BROW.FAN[1]), smoothstep(K.BROW.FAN_X[0], K.BROW.FAN_X[1], ax));
                hu = ax.mul(THREE.cos(th)).add(pmm.y.mul(THREE.sin(th)));
                hv = pmm.y.mul(THREE.cos(th)).sub(ax.mul(THREE.sin(th)));
            }
            const sn = THREE.mx_noise_float(vec3(hu.div(sl), hv.div(sp), pmm.z.div(sl)))
                .add(THREE.mx_noise_float(vec3(hu.div(sl * 0.45).add(7.3), hv.div(sp * 0.43), pmm.z.div(sl))).mul(0.5));
            const sk = smoothstep(K.BROW.STREAK_FADE[1], K.BROW.STREAK_FADE[0], fw).mul(K.BROW.STREAK);
            bw = bw.mul(mix(float(1.0), sn.mul(0.9).add(0.6).clamp(0.0, 1.0), sk));
        }
        alb = mix(alb, alb.mul(browC), bw.mul(U.browMax ?? K.BROW.MAX));
    }

    if (coolW) alb = alb.mul(mix(vec3(1.0), vec3(...S2.UNDER.COOL), coolW.clamp(0.0, 1.0)));

    if (poreShade) alb = alb.mul(poreShade.mul(S2.PORE.SHADE).mul(dry).mul(U.pores).oneMinus());
    let poreHole = null, poreLit = null;
    if (poreDot) { const PR = K.PORES, own = poreDot.mul(K.SKIN1?.AGE && U.skinAgeA ? poreAmp.mul(U.skinAgeA.x.mul(PR.YEARS[3]).add(1.0)) : poreAmp).mul(dry).mul(notLip).mul(U.pores), dark = vec3(...PR.TINT.map((x) => x * (U.skinMaps?.meta?.sex !== 'M' ? PR.HER[1] / PR.HER[0] : 1.0))).mul(own).mul(mix(float(PR.NEAR[2]), float(1.0), smoothstep(PR.NEAR[0], PR.NEAR[1], fw))).mul(mix(float(1.0), float(PR.DEEP), smoothstep(PR.SHADE.TONE[0], PR.SHADE.TONE[1], U.melanin))); poreHole = own; alb = alb.mul(vec3(1.0).sub(dark.mul(PR.SKY))); poreLit = vec3(1.0).sub(dark.mul(1.0 - PR.SKY)); }
    const GR = K.MOTTLE.DEEP?.GRAIN;
    if (poreBoth && GR && K.PORES) { const SH = K.PORES.SHADE; alb = alb.mul(vec3(1.0).sub(vec3(...SH.AT).mul(poreBoth.mul(smoothstep(GR.NEAR[0], GR.NEAR[1], fw)).mul(smoothstep(GR.FAR[1], GR.FAR[0], fw)).mul(smoothstep(SH.TONE[1], SH.TONE[0], U.melanin)).mul(dry).mul(notLip).mul(Z2 && Z2.lid ? smoothstep(K.PORES.NONE.LID[0], K.PORES.NONE.LID[1], Z2.lid).oneMinus() : float(1.0)).mul(U.pores)))); }
    if (poreBoth && GR && U.skinDeep) alb = alb.mul(poreBoth.mul(smoothstep(GR.NEAR[0], GR.NEAR[1], fw)).mul(smoothstep(GR.FAR[1], GR.FAR[0], fw)).mul(U.skinDeep.x).mul(dry).mul(notLip).mul(U.pores).oneMinus());
    const palmMM=K.MICRO && SM && src.userData.set==='BODY' ? palmDepthMM(pmm,fw,U.skinMaps) : null;
    const thumb=palmMM?thumbRelief(pmm,fw,U.skinMaps):null;
    if(palmMM){
        const tint=palmMM.mul(1.90).mul(thumb.heel.mul(.27).oneMinus()).add(thumb.tone.mul(.31));
        alb=alb.mul(tint.oneMinus());
    }
    if (beardW) {
        const BK = S2.BEARD;

        const hl = U.skinBeardHair.r.mul(0.3).add(U.skinBeardHair.g.mul(0.5)).add(U.skinBeardHair.b.mul(0.2)).max(0.0).sqrt();
        const dark = float(0.62).sub(hl).div(0.45).clamp(0.0, 1.0);

        const bw = beardW.min(1.0).mul(dark);
        alb = alb.mul(vec3(1.0).sub(vec3(...BK.SHADE).mul(bw).mul((BK.WASH ?? 1.0))));
        if (stubble) {
            const bz = beardZ.min(1.0).mul(dark);
            alb = alb.mul(vec3(1.0).sub(vec3(...BK.SHADE).mul(stubble.y).mul(bz).mul(BK.DOT.HALO[1] / 0.36)));
            alb = mix(alb, mix(alb.mul(0.18), U.skinBeardHair.rgb, 0.65), stubble.x.mul(bz).mul(BK.DOT.DARK));
        }
    }
    if (S2 && S2.DEBUG && Z2) {
        const cols = [vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), vec3(0.0, 0.3, 1.0)];
        String(S2.DEBUG).split(',').slice(0, 3).forEach((n, i) => { if (Z2[n]) alb = mix(alb, cols[i], Z2[n].mul(0.8)); });
    }

    const made = PK && src.userData.set === 'HEAD' && U.makeup && U.lidChart && U.skinMaps.meta?.landmarks?.HEAD ? U.makeup : null;
    const madeP = made ? (opts.geometry?.attributes?._restbase ? attribute('_restbase', 'vec3') : positionGeometry).mul(1000.0) : null;
    if (made) {
        made.materials.push(m);
        m.madeUp = made.on;
        const bare = alb;
        alb = byMakeup(m, bare, () => {

            const k = makeupAt(U, THREE.uv(), madeP, U.skinMaps.meta.landmarks.HEAD), warm = mix(bare, made.blush[0], k.w.mul(bare.dot(THREE.vec3(0.2126, 0.7152, 0.0722)).div(0.40).clamp(0.10, 1.0).pow(0.85)));
            return mix(mix(mix(warm, made.shadow[0], k.x), made.liner[0], k.z), made.liner[0], k.y);
        });
        const painted = alb.sub(bare).abs().dot(vec3(1.0)).div(alb.add(bare).dot(vec3(1.0)).max(1.0e-4));
        asLit = asLit.max(byMakeup(m, float(0.0), () => smoothstep(0.06, 0.20, painted)));
    }
    if (nail && U.nail) { const worn = nail.on.mul(mix(U.nail.wear.x, U.nail.wear.y, nail.foot)); alb = mix(alb, mix(U.nail.hands, U.nail.toes, nail.foot), worn); asLit = asLit.max(worn); }
    m.colorNode = alb.mul(U.tint);
    if(foldContact)m.colorNode=m.colorNode.mul(foldContact.mul(.285).oneMinus());

    let fuzz = null;
    if (R5.T3) {
        const T3 = R5.T3;
        const melZ = pig.r.sub(0.5).mul(K.LOG_RANGE);
        const mask = dry.mul(notLip).mul(smoothstep(T3.MEL[0], T3.MEL[1], melZ)).mul(smoothstep(T3.FADE[1], T3.FADE[0], fw));
        fuzz = mix(vec3(1.0), alb.mul(U.tint), T3.TINT).mul(T3.STRENGTH).mul(mask);

        if (S1 && S1.FUZZ_DEEP) {
            const dp = smoothstep(S1.FUZZ_DEEP.KEY[0], S1.FUZZ_DEEP.KEY[1], U.melanin);
            fuzz = mix(fuzz, alb.mul(U.tint).mul(T3.STRENGTH * S1.FUZZ_DEEP.GAIN).mul(mask), dp);
        }
    }

    const fade = smoothstep(K.MICRO_FADE[1], K.MICRO_FADE[0], fw);

    const strength = pig.a.mul(U.pores);

    let vermilion=null,lipGrain=null,lipWet=null,lipFilm=null;
    if (lipT && Z2?.lipGrad && opts.geometry?.attributes?.mouthSock) {
        const center=THREE.smoothstep(.02,.42,Z2.lipGrad);
        const dryEdge=THREE.smoothstep(.18,.76,lipT).mul(Z2.perioral).mul(U.mouthOn);
        vermilion=dryEdge.mul(center.mul(.74).add(.26));
        const q=pmm;
        const variation=THREE.mx_noise_float(q.mul(THREE.vec3(.41,.58,.38)));

        const pulse=THREE.mx_noise_float(q.mul(THREE.vec3(.26,.19,.15)).add(4.8));
        const sweep=q.x.mul(q.x).mul(.0108).mul(Z2.upper.mul(-1.36).add(1.));
        const warp=q.y.sub(sweep).add(q.z.mul(.13)).add(pulse.mul(.55)).add(variation.mul(.105));
        const t=THREE.vec3(q.x.mul(.265),warp.mul(2.1),q.z.mul(.57));
        const w1=THREE.mx_noise_float(t);
        const w2=THREE.mx_noise_float(t.mul(THREE.vec3(2.5,1.9,1.7)).add(2.8));
        const width=THREE.fwidth(warp);
        const mid=THREE.smoothstep(.11,.242,width).oneMinus();
        const small=THREE.smoothstep(.062,.168,width).oneMinus();
        const wave=warp.mul(13.9).add(w1.mul(2.25)).add(w2.mul(.41)).sin();
        const strength=variation.mul(.76).add(.96).clamp(.55,1.29);
        const relief=wave.mul(.61).add(w1.mul(.85)).mul(mid).add(w2.mul(.53).mul(small));
        const outer=THREE.smoothstep(6.,18.,q.x.abs());
        const active=vermilion.mul(Z2.upper.mul(-.62).add(1.)).mul(strength).mul(outer.mul(-.85).add(1.));
        lipGrain=relief.mul(.023).mul(active);
        lipWet=variation.mul(.33).add(.965).sub(Z2.upper.mul(.22)).clamp().mul(vermilion);

        const face=THREE.smoothstep(.08,.55,Z2.lipGrad)
            .mul(THREE.smoothstep(.90,1.,Z2.lipGrad).mul(.48).oneMinus());
        const fleck=variation.mul(.67).add(relief.mul(.26)).add(.84).clamp(.18,1.);
        lipFilm=vermilion.mul(face).mul(fleck).mul(Z2.upper.mul(.81).oneMinus())
            .mul(THREE.smoothstep(9.,24.,q.x.abs()).mul(.85).oneMinus());
        const dye=THREE.vec3(1.012,.968,1.086).sub(1.)
            .add(variation.mul(THREE.vec3(.06,.105,.086))).mul(vermilion);
        m.colorNode=m.colorNode.mul(dye.add(relief.mul(.065).mul(active)).add(1.));
    }
    let nrm = nDetail || normalView;
    if (nDetail) m.normalNode = nDetail;
    let varN = varMap, canthusShade=null;
    if (K.MICRO) {
        let hM = microRelief(pmm, strength.mul(fade)).mul(1e-3);

        const nl = U.skinMaps?.meta?.landmarks?.BODY;
        if (SM && nl && Number.isFinite(nl.ny) && Number.isFinite(nl.zf) &&
            U.skinWrBodyA && ['HEAD','BODY'].includes(src.userData.set)) {
            const q = pmm;
            const d = q.y.sub(nl.ny).add(q.z.sub(nl.zf).mul(.313)).sub(nl.ny>1400 ? 49.97 : 45.56);
            const band = smoothstep(-65.,-19.,d).mul(smoothstep(-4.,10.,d).oneMinus())
                .mul(smoothstep(63.,81.,q.x.abs()).oneMinus());

            const u = q.x.mul(q.x).add(20.).sqrt().mul(.60).sub(q.z.mul(.73));
            const drift = THREE.mx_noise_float(q.mul(.16));
            const a = q.y.add(u.mul(.7)).add(drift.mul(1.07));
            const b = q.y.sub(u.mul(.62)).sub(drift.mul(.69));

            const long = THREE.mx_noise_float(vec3(q.x.mul(.32),a.mul(1.52),q.z.mul(.31)));
            const short = THREE.mx_noise_float(vec3(q.x.mul(.47),b.mul(1.71),q.z.mul(.49)));
            const grain = long.mul(.91).add(short.mul(.83)).sub(long.mul(short).mul(.79));
            const filtered = smoothstep(.19,.59,fw).oneMinus();
            const height = grain.mul(.000045).mul(band).mul(filtered).mul(U.skinWrBodyA.w);
            hM = hM.add(height);
            if(nDiff){
                const slope=bumpFromHeight(height,normalView).sub(normalView);
                nDiff=nDiff.map((n,i)=>n.add(slope.mul([.42,.68,.84][i])).normalize());
            }
        }
        if (moleH) hM = hM.add(moleH.mul(1e-3));
        if (src.userData.set==='HEAD' && SM && U.skinWrA && U.skinMaps.meta?.landmarks?.HEAD) {
            const height=lateralRelief(m,pmm,U.skinMaps.meta.landmarks.HEAD,U.skinWrA,U.skinAgeB.w);
            hM=hM.add(height);

            if(nDiff){
                const slope=bumpFromHeight(height,normalView).sub(normalView);
                nDiff=nDiff.map((n,i)=>n.add(slope.mul([.43,.73,.89][i])).normalize());
            }
            canthusShade=height.mul(-1000.).clamp(.0,.21);

            const age=U.skinWrA.z.clamp();
            const bank=height.mul(1000.).clamp(-.183,.06);
            const gain=age.mul(1.32).add(.22).add(smoothstep(.42,1.,age).mul(1.25));
            const soft=bank.mul(gain).clamp(-.33,.138);
            m.colorNode=m.colorNode.mul(soft.mul(vec3(.82,1.12,1.18)).add(1.));

        }
        if(palmMM){

            const valley=(nail ? palmMM.add(thumb.height).sub(nail.rise) : palmMM.add(thumb.height)).mul(-.001);
            hM=hM.add(valley);
            if(nDiff){
                const tilt=bumpFromHeight(valley,normalView).sub(normalView);
                const active=smoothstep(.0,.009,nail ? palmMM.add(thumb.height.abs()).add(nail.rise) : palmMM.add(thumb.height.abs()));
                const less=nail ? THREE.step(.002,nail.rise) : null;
                nDiff=nDiff.map((n,i)=>mix(n,n.add(nail ? tilt.mul(mix(float(1.),float(FOLD.RED[i]),less)) : tilt).normalize(),active));
            }
        }
        if (lipGrain) {
            const hLip=lipGrain.mul(.001);
            hM=hM.add(hLip);
            if(nDiff) {
                const relief=bumpFromHeight(hLip,normalView).sub(normalView);
                nDiff=nDiff.map((n,i)=>mix(n,n.add(relief).normalize(),vermilion.mul(.18+i*.19)));
            }
        }
        nrm = bumpFromHeight(hM, nDetail);
        m.normalNode = nrm;
        varN = varN.add(strength.mul(fade.oneMinus()).mul(K.MICRO_VAR));
    }

    if (K.MOUTH) {

        nrm = mix(nrm, normalView, mucosaMask.mul(K.MOUTH.INNER_SMOOTH)).normalize();
        m.normalNode = nrm;
        varN = varN.mul(float(1.0).sub(mucosaMask.mul(K.MOUTH.INNER_SMOOTH)));
    }

    if (nDiff) {
        let off = foldW;
        if (K.MOUTH) off = off ? off.max(mucosaMask.mul(K.MOUTH.INNER_SMOOTH)) : mucosaMask.mul(K.MOUTH.INNER_SMOOTH);
        if (off) { const o1 = off.clamp(0.0, 1.0); nDiff = nDiff.map((n) => mix(n, nrm, o1).normalize()); }
    }
    if (rimWeight) {
            const w=rimWeight;
            const open=THREE.smoothstep(.001,.004,U.mouthAB.y).mul(U.mouthOn);
            rim549=THREE.smoothstep(opts.geometry.attributes._lip ? .025 : .24,.89,w).mul(open);
            const up=U.mouthN.cross(U.mouthU);
            const crest=THREE.cameraViewMatrix.mul(THREE.vec4(U.mouthN.add(up.mul(.60)),0.)).xyz.normalize();
            const bridge=n=>mix(n,crest,rim549.mul(.85)).normalize();
            nrm=bridge(nrm);
            m.normalNode=nrm;
            if (nMacro) nMacro=bridge(nMacro);
            if (nDiff) nDiff=nDiff.map(bridge);
    }
    const dx = nrm.dFdx(), dy = nrm.dFdy();
    varN = varN.add(dx.dot(dx).add(dy.dot(dy)).mul(2.0 * K.SAA_SIGMA2).min(K.SAA_KAPPA));

    let sB1 = surf.b;
    if (S1 && S1.OIL && U.skinOil) {
        const zone = maskA ? maskA.x.add(maskB.w).add(maskB.y.mul(0.5)).mul(1.0 - S1.OIL.BASE).add(S1.OIL.BASE).clamp(0.0, 1.0) : float(S1.OIL.BASE);
        sB1 = sB1.mul(U.skinOil.sub(0.5).mul(-S1.OIL.GAIN).mul(zone).mul(dry).add(1.0));
        if (S1.AGE && U.skinAgeA) sB1 = sB1.add(U.skinAgeA.x.mul(S1.AGE.DRY).mul(dry));
    }

    if (S2 && S2.GLOSS && SM) {
        const G = S2.GLOSS;
        let zf = piece(U.melanin, G.KEYS, G.ROUGH);
        if (Z2 && Z2.forehead) {
            zf = zf.mul(Z2.forehead.mul(G.ZONE.forehead - 1.0).add(Z2.nose.max(Z2.bridge).mul(G.ZONE.nose - 1.0))
                .add(Z2.cheek.mul(G.ZONE.cheek - 1.0)).add(Z2.chin.mul(G.ZONE.chin - 1.0)).add(1.0));
        }
        sB1 = mix(sB1, sB1.mul(zf), dry);
    }
    if (film569) sB1=sB1.mul(film569.mul(-.385).add(1.));
    if (K.PORES && Z2 && Z2.lid && S2?.GLOSS && SM) sB1 = sB1.mul(piece(U.melanin, S2.GLOSS.KEYS, K.PORES.NONE.ROUGH).sub(1.0).mul(notLip.oneMinus().max(smoothstep(K.PORES.NONE.LID[0], K.PORES.NONE.LID[1], Z2.lid))).mul(dry).add(1.0));
    if (K.PORES && Z2 && Z2.nose) sB1 = sB1.mul(Z2.nose.mul(K.PORES.TIP[U.skinMaps?.meta?.sex === 'M' ? 'M' : 'F'] - 1.0).mul(dry).add(1.0));
    let rz = mix(sB1, float(0.12), U.wet.max(surf.a.mul(0.6)));
    if (K.MOUTH) rz = mix(rz, float(K.MOUTH.INNER_ROUGH), mucosaMask);
    if (lipCorner) rz = mix(rz, float(K.MOUTH.CORNER.rough), lipCorner);
    if (lipWet) rz=mix(rz,rz.min(.32),lipWet);
    if (lipFilm) rz=mix(rz,rz.min(.198),lipFilm);
    if (nail) rz = mix(rz.max(nail.fold.mul(U.wet.oneMinus()).mul(NAILS.ROUGH)), U.nail ? mix(U.nail.wear.z, U.nail.wear.w, nail.foot) : float(0.26), nail.on);
    if (lipCover && U.lipGloss) rz = mix(rz, float(LL.GLOSS_ROUGH), lipCover.mul(U.lipGloss));
    if (made) {
        const skinR = rz;
        rz = byMakeup(m, skinR, () => { const k = makeupAt(U, THREE.uv(), madeP, U.skinMaps.meta.landmarks.HEAD); return mix(mix(skinR, float(0.30), k.x.mul(made.shadow[1].y)), float(0.62), k.y.max(k.z).mul(0.8)); });
    }
    m.roughnessNode = rz.mul(rz).mul(rz).mul(rz).add(varN).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = aux.r.max(surf.a.mul(K.WET_AO_FLOOR));
    if(thumb)m.aoNode=mix(m.aoNode,m.aoNode.max(.93),thumb.heel.mul(.70));
    if (K.AO_FLOOR) m.aoNode = m.aoNode.max(dry.mul(K.AO_FLOOR));
    if(canthusShade)m.aoNode=m.aoNode.mul(canthusShade.mul(-.76).add(1.));
    if (wrLine) m.aoNode = m.aoNode.mul(wrLine.mul(S1.WRINKLE.AO).oneMinus());
    if (nail) m.aoNode = m.aoNode.mul(nail.groove.mul(FOLD.DARK).oneMinus());

    let rollOpen = null, rollLit = null;
    if (K.MOUTH && K.MOUTH.ROLL_SPEC_OPEN_M) {
        const open_ = smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], U.mouthAB.y).mul(U.mouthOn);

        rollOpen = mucosaMask.mul(open_);

        if (K.MOUTH.ROLL_DIRECT && lipRoll) {
            rollLit = (lipBand ? THREE.max(lipRoll, lipBand) : lipRoll).mul(open_).mul(K.MOUTH.ROLL_DIRECT);
            if (lipCorner) rollLit = rollLit.mul(float(1.0).sub(lipCorner));
        }
        if (K.MOUTH.ROLL_AO) m.aoNode = m.aoNode.max(rollOpen.mul(K.MOUTH.ROLL_AO));
    }

    if (lipContact) m.aoNode = m.aoNode.max(lipContact.mul(K.MOUTH.CONTACT_AO));

    const cornerShade = lipCorner ? mix(float(1.0), float(K.MOUTH.CORNER.ao), lipCorner) : null;
    if (cornerShade) m.aoNode = m.aoNode.mul(cornerShade);
    if (wallSideAO) m.aoNode = m.aoNode.mul(wallSideAO);

    let mouthSpec = null;
    if (K.MOUTH) {
        const mvis = apertureVisibility(U, THREE.positionWorld, THREE.normalWorld.normalize());
        m.aoNode = m.aoNode.mul(mix(float(1.0), mvis, mouthMask));
        if(opts.geometry?.attributes?.mouthSock && K.MOUTH.ON)
            m.oralReturn=oralReturn(U,m.aoNode,vec3(.080,.045,.036)).mul(mouthMask);
        if (rim549) {
            rollLit=THREE.max(rollLit || float(0.),rim549.mul(.94));
            m.aoNode=m.aoNode.max(rim549.mul(.86));
        }
        mouthSpec = mix(float(1.0), apertureSpecVis(U, THREE.positionWorld, THREE.normalWorld.normalize(), 0.18), mouthMask);

        if (K.MOUTH.ROLL_SPEC && rollOpen) {
            const Rv = THREE.reflect(THREE.positionWorld.sub(THREE.cameraPosition).normalize(), THREE.normalWorld.normalize());
            const outward = smoothstep(K.MOUTH.ROLL_SPEC[0], K.MOUTH.ROLL_SPEC[1], Rv.dot(U.mouthN));
            mouthSpec = mouthSpec.mul(mix(float(1.0), outward, rollOpen));
        }
        if (lipCorner) mouthSpec = mouthSpec.mul(float(1.0).sub(lipCorner));
        if (K.MOUTH.DEBUG === 'vis') m.emissiveNode = vec3(mvis.mul(mouthMask), mouthMask.mul(0.25), 0.0);
    }
    m.ior = K.IOR;
    m.specularIntensity = 1.0;

    if (S2 && S2.GLOSS && SM) {
        const ks = mix(float(1.0), piece(U.melanin, S2.GLOSS.KEYS, S2.GLOSS.SPEC), dry);
        m.specularIntensityNode = browDull ? ks.min(1.0).mul(browDull.oneMinus()) : ks.min(1.0);
        m.specularColorNode = nail ? vec3(ks.max(1.0)).mul(nail.on.mul(0.44).add(1.0)) : vec3(ks.max(1.0));
    }

    if (Z2?.foldEnd) {
        let coverage = Z2.foldEnd.mul(.64);
        const shut = m.userData.lidPocket;
        if(shut) coverage = coverage.max(Z2.pocket.mul(THREE.mix(shut.eyeBlinkRight,shut.eyeBlinkLeft,Z2.pocketLeft)));
        const reach = coverage.oneMinus();
        mouthSpec = mouthSpec ? mouthSpec.mul(reach) : reach;
    }

    const tissue = aux.g.mul(K.TISSUE_MAX);
    const f0 = ((K.IOR - 1) / (K.IOR + 1)) ** 2;
    let thickMM = surf.g.mul(K.THICK_MAX);

    if (SM && S1.THIN_LOD && src.thicknessMap) {
        thickMM = mix(thickMM, thickMM.max(texture(src.thicknessMap, uv()).level(S1.THIN_LOD - lo(src.thicknessMap)).g.mul(K.THICK_MAX)), dry);
    }
    if (R5.T6) {
        thickMM = mix(thickMM, thickMM.mul(thickMM).add(R5.T6.MIN_MM * R5.T6.MIN_MM).sqrt(), dry);
    }
    if (K.TRANS_STRETCH) {
        const pw = THREE.positionWorld;
        const aPosed = pw.dFdx().cross(pw.dFdy()).length();
        const aRest = positionGeometry.dFdx().cross(positionGeometry.dFdy()).length();
        const stretch = aPosed.div(aRest.max(1.0e-12));
        thickMM = thickMM.max(smoothstep(K.TRANS_STRETCH.S[0], K.TRANS_STRETCH.S[1], stretch).mul(K.TRANS_STRETCH.MM));
    }

    let aoD = aoMS ? aoMS.max(surf.a.mul(K.WET_AO_FLOOR)) : null;
    if (aoD && rollOpen && K.MOUTH.ROLL_AO) aoD = aoD.max(rollOpen.mul(K.MOUTH.ROLL_AO));
    if (aoD && lipContact) aoD = aoD.max(lipContact.mul(K.MOUTH.CONTACT_AO));
    if (aoD && rim549) aoD=aoD.max(rim549.mul(.93));
    const nose = PK && src?.userData?.set === 'HEAD' && aoMS && K.NOSTRIL ? K.NOSTRIL[U.skinMaps?.meta?.sex] : null;
    if (nose) {
        const pit = smoothstep(0.95, 1.25, THREE.vec3(pmm.x.abs(), pmm.y, pmm.z).sub(THREE.vec3(...nose.AT)).div(THREE.vec3(...nose.HALF)).length()).oneMinus().mul(smoothstep(K.NOSTRIL.AO[0], K.NOSTRIL.AO[1], aoMS).oneMinus()).toVar(), left = pit.mul(1.0 - K.NOSTRIL.LEFT).oneMinus().toVar();
        m.colorNode = m.colorNode.mul(left);
        cavity = cavity ? cavity.mul(left) : left;
    }
    if (poreHole) { const hole = poreHole.mul(K.PORES.GLEAM).oneMinus().clamp(0.0, 1.5); cavity = cavity ? cavity.mul(hole) : hole; }
    m.skin = {
        lut,
        poreLit,
        diffuse: m.colorNode,
        f0: vec3(f0, f0, f0),
        uMel, vBlood,
        curv: surf.r.mul(tissue.div(K.TISSUE_REF).clamp(0.4, 1.4)).clamp(0.0, 1.0),
        thickMM,
        thickM: thickMM.mul(1e-3),
        ao: rim549 ? aux.r.max(rim549.mul(.91)) : aux.r,
        cornerSky,

        aoShadow: aoMS ? rim549 ? aoMS.max(rim549.mul(.91)) : aoMS : null,
        echo: echoAt ? echoAt.mul(smoothstep(K.RIM.ECHO.FACE[0], K.RIM.ECHO.FACE[1], THREE.normalWorldGeometry.y.negate())) : null,
        marginEcho,
        noseBack,
        aoDirect: aoD || m.aoNode,
        msFloor: K.MICRO_SHADOW_FLOOR ? dry.mul(K.MICRO_SHADOW_FLOOR) : null,
        faceFilm:lipFilm ? lipFilm.max(film569 || float(0.)) : film569,
        combPoint: pmm,
        nGeo: nMacro,

        asLit: asLit.max(K.MOUTH ? mouthMask : float(0.0)).max(smoothstep(0.45, 0.65, U.tint.r.min(U.tint.g).min(U.tint.b).div(U.tint.r.max(U.tint.g).max(U.tint.b).max(1.0e-4))).oneMinus()),
        shown: U.skinShown || null,
        nDiff,

        lobeMix: S2 && S2.GLOSS && S2.GLOSS.MIX && SM ? piece(U.melanin, S2.GLOSS.KEYS, S2.GLOSS.MIX) : null,
        specVis: mouthSpec,
        cavity,
        fuzz, fuzzRough: R5.T3 ? R5.T3.ROUGH : null,
        fuzzFres: R5.T3 ? R5.T3.FRES : null,

        mouthMask: K.MOUTH ? mouthMask : null,
        headBehind: K.SKULL && src.userData?.set === 'HEAD' ? (L) => throughHead(U, L) : null,
        mouthDirectFn: K.MOUTH ? (L) => apertureDirect(U, L) : null,

        mouthShade: (cornerShade || wallDeep) ? (cornerShade || float(1.0)).mul(wallDeep || float(1.0)) : null,
        rollLit,
        lipMask: K.MOUTH ? lipNear : null,

        lipBehind: K.MOUTH && K.MOUTH.ROLL_SPEC_OPEN_M ? (L) => mix(float(1.0), smoothstep(-0.30, -0.05, L.dot(THREE.cameraViewMatrix.mul(THREE.vec4(U.mouthN, 0.0)).xyz.normalize())),
            eyeFront ? lipNear.mul(smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], U.mouthAB.y)).max(eyeFront) : lipNear.mul(smoothstep(K.MOUTH.ROLL_SPEC_OPEN_M[0], K.MOUTH.ROLL_SPEC_OPEN_M[1], U.mouthAB.y))) : null,
    };
    m.name = TEX ? `human_skin_${src.userData?.set || 'tex'}` : 'human_skin';

    if (K.SCREEN_AO && K.SCREEN_AO.WEIGHT < 1) m.userData.screenAO = K.SCREEN_AO.WEIGHT;
    return m;
}

export function eyeMaterial(src, U, side, eyeK) {

    const { vec2, vec3, vec4, float, mix, smoothstep, step, sin, cos, atan, length, normalize, refract, abs,
        positionGeometry, cameraPosition, modelWorldMatrixInverse, mx_noise_float, mx_worley_noise_float } = THREE;
    const R = eyeK.globe_mm / 2, RC = eyeK.cornea_r_mm, RL = eyeK.limbus_d_mm / 2, ZI = eyeK.iris_z_mm;
    const ZC = Math.sqrt(R * R - RL * RL) - Math.sqrt(RC * RC - RL * RL);
    const p = positionGeometry.mul(1000.0);
    const cam = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1.0)).xyz.mul(1000.0);
    const vd = p.sub(cam).normalize();
    const nC = p.sub(vec3(0.0, 0.0, ZC)).normalize();
    const rd = refract(vd, nC, 1.0 / 1.376);

    const tt = float(ZI).sub(p.z).div(rd.z.min(-1e-3));
    const q = p.add(rd.mul(tt));
    const rho = length(q.xy);
    const ang = atan(q.y, q.x);
    const rp = U.pupil.mul(0.5).mul(U.t ? pupilUnrest(U) : 1.0);
    const RI = float(RL - 0.12);
    const tI = rho.sub(rp).div(RI.sub(rp)).clamp(0.0, 1.0);
    const irisCol = side === 'L' ? U.irisL : U.irisR;

    const fib = mx_noise_float(vec3(cos(ang).mul(38.0), sin(ang).mul(38.0), tI.mul(4.0)))
        .add(mx_noise_float(vec3(cos(ang).mul(90.0), sin(ang).mul(90.0), tI.mul(9.0))).mul(0.5));
    const colPos = float(0.30).add(mx_noise_float(vec3(cos(ang).mul(5.0), sin(ang).mul(5.0), 3.0)).mul(0.05));
    const collar = smoothstep(0.07, 0.0, abs(tI.sub(colPos)));
    const crypt = smoothstep(0.30, 0.05, mx_worley_noise_float(vec3(cos(ang).mul(7.0), sin(ang).mul(7.0),
        tI.mul(2.2)), 0.9)).mul(smoothstep(0.30, 0.45, tI)).mul(smoothstep(0.85, 0.65, tI));
    const limbal = smoothstep(0.78, 1.0, tI);
    let iris = irisCol.mul(fib.mul(0.35).add(1.0)).mul(collar.mul(0.45).add(1.0)).mul(crypt.mul(-0.55).add(1.0))
        .mul(limbal.mul(-0.75).add(1.0));

    iris = iris.mul(smoothstep(0.0, 0.05, tI).mul(0.6).add(0.4));

    const EYES = !!(src && src.map);
    if (EYES) {
        const ex = src.userData || {};
        const ref = ex.iris_ref_lin || [0.083, 0.048, 0.0136];
        const pref = float(ex.pupil_ref_mm ?? 1.8);
        src.map.anisotropy = K.ANISOTROPY;
        const rhoT = mix(pref, RI, tI);
        const qT = q.xy.mul(rhoT.div(rho.max(1.0e-4)));
        const uvI = vec2(qT.x.div(2.0 * 12.5).add(0.5), float(0.5).sub(qT.y.div(2.0 * 12.5)));
        if (ex.iris_mode === 'structure') {

            const IR = K.IRIS;
            const st = THREE.texture(src.map, uvI).r.div(ex.structure_mid_lin ?? 0.214).max(1.0e-4).pow(IR.CONTRAST);
            const coll = smoothstep(IR.COLLARETTE[0], IR.COLLARETTE[1], tI);
            const inner = side === 'L' ? U.irisInnerL : U.irisInnerR;

            const lim = U.irisLimbal || vec2(IR.LIMBAL[0], IR.LIMBAL[1]);
            iris = mix(irisCol.mul(inner), irisCol, coll).mul(st)
                .mul(float(1.0).sub(smoothstep(lim.x, float(1.0), tI).mul(lim.y)))
                .mul(smoothstep(0.0, IR.RUFF[0], tI).mul(1.0 - IR.RUFF[1]).add(IR.RUFF[1])).mul(IR.LIGHT ?? 1);
        } else {
            iris = THREE.texture(src.map, uvI).rgb.mul(irisCol).div(vec3(...ref));
        }
    }

    const spiralArm = sin(ang.mul(3.0).add(rho.max(0.2).log().mul(6.0)).add(U.t.mul(0.6))).mul(0.5).add(0.5);
    iris = mix(iris, irisCol.mul(spiralArm.mul(1.6).add(0.3)), U.spiral);
    const pupilM = smoothstep(rp.add(0.08), rp.sub(0.08), rho);
    const irisCore = mix(iris, vec3(0.004, 0.004, 0.005), pupilM);

    const off = length(p.xy).div(R);
    const vess = smoothstep(0.08, 0.0, abs(mx_noise_float(p.mul(0.55)))).mul(smoothstep(0.55, 0.95, off)).mul(0.5);
    let sclera = EYES ? THREE.texture(src.map, THREE.uv()).rgb : mix(vec3(0.70, 0.64, 0.60), vec3(0.62, 0.50, 0.46),
        smoothstep(0.45, 0.95, off)).mul(vess.mul(-0.35).add(1.0)).add(vec3(0.08, 0.0, 0.0).mul(vess));

    if (EYES && K.SCLERA) {
        const sv = smoothstep(K.SCLERA.VESS_W, 0.0, abs(mx_noise_float(p.mul(K.SCLERA.VESS_F))))
            .mul(smoothstep(K.SCLERA.AT[0], K.SCLERA.AT[1], off));
        sclera = sclera.mul(mix(vec3(1.0), vec3(...(K.BALL_LIGHT || K.SCLERA).CORNER), smoothstep(K.SCLERA.AT[0], K.SCLERA.AT[1], off)))
            .mul(mix(vec3(1.0), vec3(...K.SCLERA.VESS_TINT), sv.mul(K.SCLERA.VESS)));
        if (K.BALL_LIGHT) sclera = sclera.mul(whiteBy(U));
    }
    if (U.scleraTint) sclera = sclera.mul(U.scleraTint);

    const rim = length(p.xy), upDown = p.y.div(rim.max(1.0e-3)).pow2();

    const inIris = smoothstep(float(RL + 0.20).sub(upDown.mul(0.10)), float(RL - 0.55).add(upDown.mul(0.05)), rim).mul(step(0.0, p.z));
    sclera = sclera.mul(mix(vec3(1.0), vec3(0.80, 0.85, 0.92), inIris));

    const up = float(eyeK.lid_up_mm ?? 4.4), dn = float(eyeK.lid_dn_mm ?? -5.4);

    const occl = K.EYE_PARTS ? float(1.0) : float(1.0).sub(smoothstep(up.sub(2.2), up, p.y)
        .add(smoothstep(dn.add(2.0), dn, p.y)).clamp(0.0, 1.0).mul(0.55));
    const m = K.EYE_LIGHT ? new EyeNodeMaterial() : new HumanPhysicalNodeMaterial();
    m.colorNode = mix(sclera, irisCore, inIris).mul(occl);
    m.aoNode = K.EYE_PARTS ? float(eyeK.ao_ref ?? 0.88) : occl;
    m.roughnessNode = mix(float(0.12), float(0.04), inIris);
    m.metalnessNode = float(0.0);
    m.ior = 1.376;
    m.emissiveNode = irisCol.mul(U.eyeGlow).mul(inIris).mul(pupilM.oneMinus()).mul(spiralArm.mul(0.7).add(0.3));

    const cap = THREE.modelViewMatrix.mul(vec4(nC,0.0)).xyz.normalize();
    m.corneaView = mix(THREE.normalView,cap,inIris.mul(eyeLight.window.x)).normalize();

    m.reflectorWeight=mix(float(.18),float(1.),inIris);

    const axis=THREE.modelViewMatrix.mul(vec4(0.,0.,1.,0.)).xyz.normalize();
    const irisMix=THREE.smoothstep(.65,1.,tI).mul(-.33).add(.90).mul(inIris);
    m.irisDiffuseView=mix(THREE.normalView,axis,irisMix).normalize();
    if (K.NOSE_LIGHT && U.mouthN && U.mouthU) {
        const NL = K.NOSE_LIGHT, X = eyeAxes(U, THREE.uniform(side === 'L' ? 1 : -1)), nW = THREE.normalWorld, looks = nW.dot(X[0].mul(NL.TO[0]).add(X[2].mul(NL.TO[2]))).clamp().pow(NL.BALL[1]).mul(NL.BALL[0]).mul(inIris.oneMinus());
        m.noseBack = (L, lightNode) => lidTone(U).mul(looks).mul(noseFlank(X, L, THREE.modelWorldMatrix.mul(vec4(0., 0., 0., 1.)).xyz, lightNode));
    }
    if (K.BALL_LIGHT?.ASIDE) {
        const AS = K.BALL_LIGHT.ASIDE, own = (x, y, z) => THREE.modelViewMatrix.mul(vec4(x, y, z, 0.)).xyz.normalize(), ex = own(1., 0., 0.), ey = own(0., 1., 0.);

        m.throughCornea = (L) => {
            const l3 = vec3(L.dot(ex), L.dot(ey), L.dot(axis)).toVar(), way = corneaLight()({ q, l3, rc: float(RC), zc: float(ZC), rl: float(RL), rim: float(AS.RIM_MM) }).toVar(), share = smoothstep(AS.FROM[0], AS.FROM[1], l3.z).mul(inIris).toVar();
            return { light: way.w, share, entry: THREE.modelWorldMatrix.mul(vec4(way.xyz.mul(RC).add(vec3(0., 0., ZC)).mul(1e-3), 1.)).xyz.sub(THREE.positionWorld).mul(share).toVar() };
        };
    }

    const frame=U.lidFrame?.[side];
    if (frame) {
        const {uniform,positionWorld,output}=THREE;
        const hi=uniform(frame.top.matrixWorld), lo=uniform(frame.low.matrixWorld);
        const axis=(mat,x,y)=>mat.mul(vec4(x,y,0,0)).xyz;
        const delta=positionWorld.sub(uniform(frame.eye.matrixWorld).mul(vec4(0,0,0,1)).xyz);
        const point=delta.mul(1000).div(axis(hi,0,1).length().max(.001));
        const rim=frame.rim;
        const x=point.dot(axis(hi,1,0).normalize()).mul(side==='L'?1:-1);
        const s=x.div(mix(rim.z,rim.w,smoothstep(-.5,.5,x))).clamp(-1.2,1.2);
        const corner=smoothstep(.46,1.07,s.abs());
        const topY=point.dot(axis(hi,0,1).normalize());
        const lowY=point.dot(axis(lo,0,1).normalize());
        const fall=s.mul(s).mul(.70).min(.91);
        const top=ringMix170(rim.x,fall).sub(topY).max(0);
        const low=lowY.sub(ringMix170(rim.y,fall)).max(0);
        function ringMix170(height,t) {return mix(height,float(-1.55),t);}

        const arc=(gap,depth)=>gap.div(gap.pow2().add(depth*depth).sqrt());
        const upperSky=arc(top,5.8), lowerSky=arc(low,2.55);
        const medial=arc(rim.z.add(x).max(0),4.8);
        const outer=arc(rim.w.sub(x).max(0),2.7);
        const sky=upperSky.mul(.72).add(lowerSky.mul(.28)).mul(medial.add(outer).mul(.5));
        const gather=sky.mul(.78).add(.22);

        m.lidVertical=THREE.cameraViewMatrix.mul(vec4(axis(hi,0,1).normalize(),0.)).xyz;
        const recess=point.length().sub(point.dot(hi.mul(vec4(0.,0.,1.,0.)).xyz.normalize())).clamp(0.,7.);
        const BL=K.BALL_LIGHT||null;
        m.marginSlope=top.div(recess.mul(.69).add(6.4)); if(BL)m.lidKey=mix(THREE.float(BL.KEY),float(1.),inIris);

        const across=axis(hi,1,0).normalize().mul(side==='L'?1:-1);
        m.lidAcross=THREE.cameraViewMatrix.mul(vec4(across,0.)).xyz;
        m.lidFront=THREE.cameraViewMatrix.mul(vec4(hi.mul(vec4(0.,0.,1.,0.)).xyz.normalize(),0.)).xyz;
        m.lidMedial=rim.z.add(x).max(0.).div(recess.mul(.80).add(9.3));
        m.lidTemple=rim.w.sub(x).max(0.).div(recess.mul(.60).add(3.25));
        m.orbitDiffuse=inIris.mul(-.42).add(1.);
        const aoWas=m.aoNode.mul(mix(float(1.),gather,eyeLight.window.x));
        m.aoNode=BL ? m.aoNode.mul(mix(float(1.),mix(float(1.),gather,mix(THREE.float(BL.SKY),THREE.float(1),inIris)),eyeLight.window.x)) : aoWas;
        const band=(y,w)=>y.div(eyeLight.reach.mul(w)).pow2().negate().exp();
        const shade=band(top,K.SHELL_LID.UP[1]).mul(K.SHELL_LID.UP[0]).mul(eyeLight.lid);
        const shade797=BL ? mix(top.div(THREE.float(BL.LID[1])).pow2().negate().exp().mul(THREE.float(BL.LID[0])).mul(eyeLight.lid),shade,inIris) : shade;
        const lift=band(low,K.SHELL_LID.LOW[1]).mul(K.SHELL_LID.LOW[0]).mul(eyeLight.lid);
        const edge=band(top,1.27).mul(.56).add(band(top,K.SHELL_LASH_MM).mul(U.shellLash??K.SHELL_LASH));
        const lower=band(low,.88).mul(.45);

        const corner797=BL ? mix(smoothstep(THREE.float(BL.NOSE[0]),float(BL.NOSE[1]),s.negate()).mul(THREE.float(BL.NOSE[2])).max(smoothstep(THREE.float(BL.TEMPLE[0]),float(BL.TEMPLE[1]),s).mul(THREE.float(BL.TEMPLE[2]))),corner.mul(.76),inIris) : corner.mul(.76);
        const occ=shade797.max(lift).max(edge).max(lower).max(corner797).clamp(0,.97).mul(THREE.float(1));
        const tint0=vec3(U.shellTint||vec3(...K.SHELL_TINT)), tint=BL ? mix(tint0,vec3(1.12,.97,.93).mul(tint0.dot(vec3(.2126,.7152,.0722))),inIris.oneMinus().mul(THREE.float(BL.GREY))) : tint0;
        const light=mix(vec3(1.),tint,occ);
        m.outputNode=vec4(output.rgb.mul(light),output.a); m.lidPaint=light;
        if(BL)m.forMachine={ aoNode:aoWas, outputNode:vec4(output.rgb.mul(mix(vec3(1.),tint0,shade.max(lift).max(edge).max(lower).max(corner.mul(.76)).clamp(0,.97))),output.a) };
    }
    if (K.RIM && U.mouthN) m.behind = (L) => smoothstep(K.RIM.BEHIND[0], K.RIM.BEHIND[1], L.dot(THREE.cameraViewMatrix.mul(vec4(U.mouthN, 0.0)).xyz.normalize()));
    m.name = 'human_eye_' + side;
    return m;
}

export const eyeLight = { window: THREE.uniform(new THREE.Vector2()), box: THREE.uniform(0.0), disc: THREE.uniform(K.EYE_LIGHT ? K.EYE_LIGHT.DISC : 0.045),
    size: THREE.uniform(new THREE.Vector2(...(K.EYE_LIGHT ? K.EYE_LIGHT.BOX : [0.19, 0.25]))),
    soft: THREE.uniform(K.EYE_LIGHT ? K.EYE_LIGHT.SOFT : 0.22), gain: THREE.uniform(1.0), lid: THREE.uniform(1.0),
    reach: THREE.uniform(1.0) };

let corneaFn = null;
const corneaLight = () => (corneaFn ??= THREE.wgslFn(`
fn human_cornea_light(q: vec3<f32>, l3: vec3<f32>, rc: f32, zc: f32, rl: f32, rim: f32) -> vec4<f32> {
    let v = q - vec3<f32>(0.0, 0.0, zc); let l = dot(v, l3); let hv = v - l3 * l; let h = max(length(hv), 1e-3);
    var f = clamp(h / (rc - 0.27326 * (rc - l)), 0.0, 1.5); var s = 0.0; var c = 1.0; var c2 = 1.0; var cd = 1.0; var slope = 1.0; var miss = 0.0;
    for (var k = 0; k < 3; k++) {
        s = sin(f); c = cos(f); let s2 = s / 1.376; c2 = sqrt(1.0 - s2 * s2); cd = c * c2 + s * s2; let tn = (s * c2 - c * s2) / cd; let run = rc * c - l;
        slope = max(rc * (c + s * tn) - run / (cd * cd) * (1.0 - c / (1.376 * c2)), 1.2); miss = rc * s - run * tn - h;
        if (k < 2) { f = clamp(f - miss / slope, 0.0, 1.5607); }
    }
    let n = l3 * c + hv * (s / h); let down = l3.z / 1.376 + (c2 - c / 1.376) * n.z;
    let light = 0.975 * (1.0 - pow(1.0 - c, 5.0)) * rc * rc * s * c * down / (h * slope * cd) * (1.0 - smoothstep(rl - rim, rl + rim, length(n.xy) * rc)) * smoothstep(-0.6, -0.1, miss);
    return vec4<f32>(n, max(light, 0.0));
}`));

const lidTone = (U) => { const T3 = THREE.vec3(...K.NOSE_LIGHT.LIDS), E = K.LOOK?.EYE; return U.shellTint && E ? U.shellTint.div(THREE.vec3(...K.SHELL_TINT)).sub(1 - E.SHELL).div(E.SHELL).clamp(0., 2.).mul(T3) : T3; };

const eyeAxes = (U, side) => { const u = U.mouthU.normalize(), z = U.mouthN.normalize(); return [u.mul(side), z.cross(u), z]; };

function noseFlank([x, y, z], L, eye, lightNode) {
    const NL = K.NOSE_LIGHT, sum = ([a, b, c]) => x.mul(a).add(y.mul(b)).add(z.mul(c)), w = THREE.cameraWorldMatrix.mul(THREE.vec4(L, 0.)).xyz.toVar(), FROM = K.BALL_LIGHT?.ASIDE?.FROM || [1.01, 1.0], faces = w.dot(sum(NL.FLANK)).clamp().mul(THREE.smoothstep(FROM[0], FROM[1], w.dot(z))); if (!lightNode?.shadowNode) return faces;
    const P = eye.add(sum(NL.AT.map((v) => v * 1e-3))).add(w.mul(NL.OUT_MM * 1e-3)).toVar(); return faces.mul(THREE.Fn((_, b) => { const at = shadowLookup(lightNode, b, true); return at ? at(P) : THREE.float(1.); })());
}

const unreached = (got, full) => { const Y = THREE.vec3(0.2126, 0.7152, 0.0722); return THREE.smoothstep(0., K.NOSE_LIGHT.REACH, got.dot(Y).div(full.dot(Y).max(1e-4))).oneMinus(); };
function globeLight(lightNode,lightColor,builder,entry=null){
    const size=lightNode?.light?.userData?.skinShadowSize;
    if(!builder.material.corneaView || !lightNode?.baseColorNode ||
        !lightNode.shadowNode || !Number.isFinite(size) || size<=.025)return lightColor;
    const radius=Math.min(.00148,.0046*size);
    return THREE.Fn((_,b)=>{
        const at=shadowLookup(lightNode,b);
        if(!at)return lightColor;
        const {positionWorld,normalWorldGeometry,vec3,float,select}=THREE;
        const n=normalWorldGeometry;
        const sign=select(n.z.greaterThanEqual(0.),float(1.),float(-1.));
        const a=float(-1.).div(sign.add(n.z));
        const xy=n.x.mul(n.y).mul(a);
        const T=vec3(float(1.).add(sign.mul(n.x).mul(n.x).mul(a)),sign.mul(xy),sign.negate().mul(n.x));
        const B=vec3(xy,sign.add(n.y.mul(n.y).mul(a)),n.y.negate());

        let acc=null;
        for(const [count,f,w,rotation] of [[6,.40,.095,0],[10,.83,.043,.21]]){
            const r=radius*f;
            for(let i=0;i<count;i++){
                const phi=rotation+2*Math.PI*i/count;
                const p=(entry?positionWorld.add(entry):positionWorld).add(T.mul(r*Math.cos(phi))).add(B.mul(r*Math.sin(phi)))
                    .sub(n.mul(r*r/.024));
                const value=at(p).mul(w);
                acc=acc?acc.add(value):value;
            }
        }
        return lightNode.baseColorNode.mul(acc);
    })();
}
class EyeLightingModel extends HumanLightingModel {
    direct({ lightDirection, lightColor, lightNode, reflectedLight }, builder) {
        const { normalView, positionViewDirection, cameraViewMatrix, diffuseColor, specularColor, specularF90, roughness,
            BRDF_Lambert, vec2, vec3, vec4, float, mix, smoothstep, fwidth, length } = THREE;
        const N = builder.material.corneaView || builder.material.glintView || normalView, V = positionViewDirection, L = lightDirection;
        if (builder.material.behind) lightColor = lightColor.mul(builder.material.behind(lightDirection));
        const through=builder.material.throughCornea && (lightNode?.light?.castShadow || lightNode?.light?.userData?.portraitWindow) ? builder.material.throughCornea(L) : null;
        const ballLight=globeLight(lightNode,lightColor,builder,through && through.entry);
        const irisNormal=builder.material.irisDiffuseView || normalView;
        let incident=ballLight;
        if(builder.material.lidVertical && lightNode?.light?.userData?.portraitWindow) {
            const sinAlt=builder.material.lidVertical.dot(L).clamp(-.97,.97);
            const slope=sinAlt.div(float(1.).sub(sinAlt.pow2()).sqrt());
            const halfAngle=eyeLight.size.y.max(.08).add(.12);
            const open=smoothstep(halfAngle.negate(),halfAngle,builder.material.marginSlope.sub(slope));

            const occluded=open.oneMinus().mul(THREE.float(.83)).mul(builder.material.lidKey||1.).mul(builder.material.orbitDiffuse).mul(eyeLight.window.x);
            incident=incident.mul(occluded.oneMinus());

            const forward=builder.material.lidFront.dot(L).max(.16);
            const dx=builder.material.lidAcross.dot(L).div(forward);
            const radius=eyeLight.size.x.max(.09).add(.16).div(forward);
            const left=smoothstep(radius.negate(),radius,builder.material.lidMedial.add(dx));
            const right0=smoothstep(radius.negate(),radius,builder.material.lidTemple.sub(dx)), AS=through && K.BALL_LIGHT.ASIDE, right=AS ? mix(right0,float(1.),smoothstep(AS.FROM[0],AS.FROM[1],builder.material.lidFront.dot(L)).mul(through.where || 1.)) : right0;
            const BL=K.BALL_LIGHT, side=builder.material.lidKey ? builder.material.lidKey.sub(BL.KEY).div(1-BL.KEY).mul(THREE.float(BL.SIDE).oneMinus()).add(THREE.float(BL.SIDE)) : 1.;
            const cut=left.mul(right).oneMinus().mul(THREE.float(.82)).mul(side).mul(builder.material.orbitDiffuse).mul(eyeLight.window.x);
            incident=incident.mul(cut.oneMinus());
        }
        const WR=K.BALL_LIGHT?.WRAP, wrap=WR && builder.material.lidKey ? float(1.).sub(builder.material.lidKey).div(1-K.BALL_LIGHT.KEY).mul(THREE.float(WR)) : null, facing=wrap ? irisNormal.dot(L).add(wrap).div(wrap.add(1.)) : irisNormal.dot(L);
        const falls=through ? mix(vec3(facing.clamp()),vec3(through.light).div((builder.material.lidPaint || vec3(1.)).max(.2)),through.share) : facing.clamp();
        reflectedLight.directDiffuse.addAssign(falls.mul(incident).mul(BRDF_Lambert({ diffuseColor: diffuseColor.rgb })));
        if (builder.material.noseBack && lightNode?.light?.castShadow) reflectedLight.directDiffuse.addAssign(builder.material.noseBack(L, lightNode).mul(unreached(vec3(falls.mul(incident)), vec3(lightNode.baseColorNode || lightColor))).mul(lightNode.baseColorNode || lightColor).mul(BRDF_Lambert({ diffuseColor: diffuseColor.rgb })));
        const R = N.mul(N.dot(V).mul(2.0)).sub(V).normalize();
        const up = cameraViewMatrix.mul(vec4(0.0, 1.0, 0.0, 0.0)).xyz;
        const Lx = up.cross(L).normalize(), Ly = L.cross(Lx);
        const c = R.dot(L);
        const uv = vec2(R.dot(Lx), R.dot(Ly)).div(c.max(1.0e-3));
        const fwu = fwidth(uv);

        const WN = K.EYE_LIGHT.WINDOW && builder.material.corneaView && lightNode?.light?.userData?.portraitWindow ? K.EYE_LIGHT.WINDOW : null;
        const half = mix(vec2(eyeLight.disc, eyeLight.disc), WN ? eyeLight.size.mul(THREE.float(WN.SIZE)) : eyeLight.size, eyeLight.box).max(fwu.mul(K.EYE_LIGHT.PIX ?? 0.0));
        const blur = roughness.pow2().mul(2.0);
        const soft = (WN ? half.mul(THREE.float(WN.SOFT)).add(blur).add(fwu.mul(THREE.float(WN.FILTER))) : half.mul(eyeLight.soft).add(blur).add(fwu)).min(half.mul(0.95));
        const q = uv.abs();
        const boxM = smoothstep(half.x.add(soft.x), half.x.sub(soft.x), q.x).mul(smoothstep(half.y.add(soft.y), half.y.sub(soft.y), q.y));
        const rr = length(uv.div(half));
        const sd = soft.x.div(half.x);
        const discM = smoothstep(sd.add(1.0), sd.oneMinus(), rr);
        const shape = mix(discM, boxM, eyeLight.box).mul(smoothstep(0.0, 0.05, c));
        const omega = mix(float(Math.PI), float(4.0), eyeLight.box).mul(half.x).mul(half.y);
        const spread = half.x.mul(half.y).div(half.x.add(blur).mul(half.y.add(blur)));
        const fres = specularColor.add(vec3(specularF90).sub(specularColor).mul(N.dot(V).clamp().oneMinus().pow(5.0)));
        const gw = builder.material.eyeGlintNode;

        const window = lightNode?.light?.userData?.portraitWindow;
        const t = uv.div(half).clamp(-1.2,1.2);
        const resolved = smoothstep(.42, .045, fwu.x.max(fwu.y));
        const centre = t.sub(vec2(-.14,.06));

        const gain = window && builder.material.corneaView
            ? centre.dot(centre).mul(-2.12).exp().mul(2.61).add(.45)
                .mul(smoothstep(.32,1.,t.y).mul(-.58).add(1.))
            : centre.dot(centre).mul(-1.63).exp().mul(1.83).add(.55)
                .mul(smoothstep(.34,1.,t.y).mul(-.38).add(1.));
        const even = WN ? mix(gain, smoothstep(.2,1.2,t.y).mul(-.16).add(1.24), THREE.float(WN.EVEN)) : gain;
        const tint = mix(vec3(1.),mix(vec3(.61,.99,1.49), vec3(.73,.80,.96), eyeLight.window.y).mul(mix(float(1.04),even,resolved)),
            eyeLight.window.x.mul(eyeLight.box));

        const overL = L.x.negate(), B = L.mul(.56).add(Lx.mul(.81).mul(overL.div(overL.abs().max(1e-4)))).sub(Ly.mul(.17)).normalize(), there = mix(float(1.), smoothstep(.02, .12, overL.abs()), THREE.float(1));
        const Bx = up.cross(B).normalize(), By = B.cross(Bx);
        const bc = R.dot(B);
        const buv = vec2(R.dot(Bx),R.dot(By)).div(bc.max(.001));
        const bw = fwidth(buv).max(vec2(.001));
        const edge = WN ? bw.mul(WN.FILTER).add(blur).add(.006) : bw.add(blur).add(.047);
        const dims = (WN ? eyeLight.size.mul(WN.SIZE*WN.SECOND[0]) : vec2(.099,.092)).max(edge.mul(.8));
        const small = smoothstep(dims.add(edge), dims.sub(edge), buv.abs());
        const point = small.x.mul(small.y).mul(smoothstep(.0,.05,bc))
            .mul(WN ? eyeLight.size.x.mul(eyeLight.size.y).mul((WN.SIZE*WN.SECOND[0])**2*WN.SECOND[1]) : float(.105*.103)).div(dims.x.mul(dims.y)).mul(eyeLight.window.y).mul(eyeLight.box);

        const film=builder.material.wetStrip;
        if(window && film){
            const p=THREE.positionView, row=film.x;
            const tan=p.dFdx().mul(row.dFdy()).sub(p.dFdy().mul(row.dFdx()));
            const T=builder.material.wetAlong || tan.div(tan.length().max(.00000001));
            const H=L.add(V).normalize();
            const along=T.dot(H);
            const width=half.x.mul(.58).add(.026);
            const source=along.div(width.max(.02)).pow2().mul(-.95).exp();
            const mid=H.dot(up).mul(.72).add(.65);
            const aa=fwidth(row).mul(.47).clamp(.0,1.5);
            const span=aa.pow2().add(.0676).sqrt();
            const arc=row.sub(mid).div(span).pow2().negate().exp().mul(.26).div(span);
            const lobe=source.mul(arc).mul(film.y).mul(smoothstep(-.14,.30,L.dot(V)));
            const energy=eyeLight.window.x.mul(eyeLight.gain).mul(.215).div(omega.max(.28));

            const GL=builder.material.wetGlints, wide=GL ? GL.half.mul(GL.half).add(aa.mul(aa)).sqrt() : null;
            const broken=GL ? along.div(width.mul(1.7).add(.03)).pow2().mul(-.95).exp().mul(row.sub(GL.row).div(wide).pow2().negate().exp()).mul(GL.half).div(wide).mul(GL.dots).mul(film.y.sign()).mul(smoothstep(-.14,.30,L.dot(V))) : null;
            reflectedLight.directSpecular.addAssign(ballLight.mul(energy).mul(broken ? lobe.add(broken) : lobe));
        }
        if (window && builder.material.wetLights) reflectedLight.directSpecular.addAssign(ballLight.mul(builder.material.wetLights).mul(smoothstep(.0, .35, normalView.dot(L))).mul(eyeLight.window.x).mul(.55));
        const weight = builder.material.reflectorWeight;
        const image = window ? tint.mul(shape) : shape, strong = fres.mul(spread).div(omega).mul(gw ? gw : 1.0).mul(eyeLight.gain);
        reflectedLight.directSpecular.addAssign(ballLight.mul(image).mul(strong));

        if (window) reflectedLight.directSpecular.addAssign((builder.material.throughCornea ? mix(ballLight, lightNode.baseColorNode || lightColor, weight.sub(.18).div(.82)) : ballLight).mul(vec3(2.16,2.86,3.94)).mul(point).mul(there).mul(weight ?? 1.).mul(strong));
    }
}

class AfterJointsNode extends THREE.Node {
    static get type() { return 'HumanAfterJointsNode'; }
    constructor(place) { super('void'); this.place = place; }
    setup(builder) {
        const p = this.place.toVar(); if (builder.needsPreviousData?.()) THREE.positionPrevious.assign(THREE.positionPrevious.add(p.sub(THREE.positionLocal))); THREE.positionLocal.assign(p);
    }
    generate() { }
}
const placedAfter = (Base, type) => class extends Base {
    static get type() { return type; }
    constructor(params) { super(params); this.afterJoints = null; }
    setupPosition(builder) { const out = super.setupPosition(builder); if (this.afterJoints) new AfterJointsNode(this.afterJoints).toStack(); return out; }
};
class EyeShellNodeMaterial extends placedAfter(THREE.MeshBasicNodeMaterial, 'HumanEyeShellPlacedNodeMaterial') { static get type() { return 'HumanEyeShellNodeMaterial'; } }
class EyeNodeMaterial extends placedAfter(HumanPhysicalNodeMaterial, 'HumanEyePlacedNodeMaterial') {
    static get type() { return 'HumanEyeNodeMaterial'; }

    copy(source) { super.copy(source); if (source.forMachine) Object.assign(this, source.forMachine); return this; }
    setupLightingModel() {
        return new EyeLightingModel(false, false, false, false, false, false);
    }
}

export function eyeShellMaterial(U = null,globe = null) {
    const { attribute, vec3, float, mix, MeshBasicNodeMaterial } = THREE;
    const a = attribute('_shell', 'vec4');

    const lash = a.z.mul(a.y.div(K.SHELL_LASH_MM).pow2().negate().exp()).mul(U?.shellLash ?? K.SHELL_LASH);

    const lid = K.SHELL_LID ? a.z.mul(a.y.div(eyeLight.reach.mul(K.SHELL_LID.UP[1])).pow2().negate().exp()).mul(K.SHELL_LID.UP[0])
        .add(a.z.oneMinus().mul(a.y.div(eyeLight.reach.mul(K.SHELL_LID.LOW[1])).pow2().negate().exp()).mul(K.SHELL_LID.LOW[0]))
        .mul(eyeLight.lid) : float(0.0);
    const occ = a.x.clamp(0.0, 1.0).pow(K.SHELL_POW ?? 1.0).mul(K.SHELL_GAIN).add(lash).max(lid).clamp(0.0, 0.97);
    const m = new EyeShellNodeMaterial();

    m.colorNode = mix(vec3(1.0), U?.shellTint ? U.shellTint : vec3(...K.SHELL_TINT), occ);
    m.transparent = true;
    m.depthWrite = false;
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.ZeroFactor;
    m.blendDst = THREE.SrcColorFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.side = THREE.DoubleSide;
    m.fog = false;

    if (globe) {
        const {modelWorldMatrixInverse,positionLocal,uniform,vec4,smoothstep} = THREE;
        const {globe_mm,cornea_r_mm,limbus_d_mm}=globe.userData;
        const r=globe_mm*.5, rc=cornea_r_mm, rl=limbus_d_mm*.5;
        const zc=Math.sqrt(r*r-rl*rl)-Math.sqrt(rc*rc-rl*rl);
        const toShell=modelWorldMatrixInverse.mul(uniform(globe.matrixWorld));
        const centre=toShell.mul(vec4(0,0,0,1)).xyz;
        const eyeAxis=toShell.mul(vec4(0,0,1,0)).xyz;
        const unit=eyeAxis.length().max(1e-5).mul(.001);
        const p=positionLocal.sub(centre), dir=p.normalize();
        const t=dir.dot(eyeAxis.normalize()).mul(zc);
        const cap=t.add(t.mul(t).add(rc*rc-zc*zc).max(.0).sqrt());

        const d=cap.add(smoothstep(r-.20,r+.29,cap).mul(.27));
        const lift=d.mul(unit).sub(p.length()).max(0.);
        m.afterJoints=positionLocal.add(dir.mul(lift));
    }
    m.name = 'human_eye_shell';
    return m;
}

const whiteBy = (U) => { const B = K.BALL_LIGHT, E = K.LOOK?.EYE, by = THREE.mix(THREE.vec3(...B.YOUNG), THREE.vec3(...B.OLD), U.skinAgeA ? U.skinAgeA.x : 0.0); return E ? by.mul(THREE.mix(THREE.vec3(1.0), THREE.vec3(...B.DEEP), THREE.smoothstep(E.MEL[0], E.MEL[1], U.melanin))) : by; };
export function eyeRingMaterial(U, lut, kind = 'ring', part = null, globe = null) {
    const { attribute, texture, vec2, float, mix, sqrt, positionGeometry, positionWorld, normalWorld, normalView,
        mx_noise_float } = THREE;
    const a = attribute('_ring', 'vec4');
    const CA = kind === 'caruncle' ? (K.CARUNCLE || null) : null;

    const RM = kind === 'ring' && part?.geometry?.attributes?._ring?.count === 200 ? K.RIM || null : null, rimDeep = RM ? THREE.smoothstep(RM.TONE[0], RM.TONE[1], U.melanin) : null;
    const place = RM ? attribute('_filmSection', 'vec4') : null, SH = RM?.SHELF || null;
    const inFold = RM ? THREE.smoothstep(RM.FOLD_W[0], RM.FOLD_W[1], a.w) : null, rimEdge = RM ? THREE.smoothstep(RM.ROWS[0], RM.ROWS[1], SH ? place.x.sub(place.w) : place.x).mul(inFold.oneMinus()) : null;
    const white = RM ? THREE.smoothstep(RM.WHITE[0], RM.WHITE[1], U.melanin).mul(inFold.oneMinus()) : null, above = RM ? place.y.negate().clamp(0.0, 1.0) : null;
    const under = RM ? white.mul(above).mul(THREE.smoothstep(RM.UNDER_AT[0], RM.UNDER_AT[1], a.z)).mul(RM.UNDER) : null, byWhite = RM ? white.mul(above.oneMinus()).add(under) : null;
    const corner = RM ? white.mul(above.oneMinus()).mul(a.z.div(0.65).clamp(0.0, 1.0).pow(K.RING_CAVITY).oneMinus()).add(under) : null;

    const toEye = SH ? THREE.smoothstep(-0.45, 0.35, place.w.sub(place.x)).mul(THREE.step(0.05, place.w)) : null;
    const living = SH && globe ? THREE.uniform(1).onObjectUpdate(() => (globe.layers.gone && !globe.userData.livingWhite ? 0 : 1)) : float(1.0);
    const seenBall = SH && globe?.userData?.globe_mm ? ((p, r) => { const v = positionWorld.sub(THREE.cameraPosition).normalize(), t = p.dot(v); return THREE.smoothstep(1.0, 0.93, p.dot(p).sub(t.mul(t)).max(0.0).sqrt().div(r)); })(positionWorld.sub(THREE.uniform(globe.matrixWorld).mul(THREE.vec4(0, 0, 0, 1)).xyz), globe.userData.globe_mm * 0.5e-3 * 0.98) : null;
    const cover = a.x.clamp(0.0, 1.0), alpha0 = RM ? mix(cover, THREE.smoothstep(0.0, RM.COVER, cover), inFold) : CA && CA.COVER ? THREE.smoothstep(CA.COVER[0] ?? 0.0, CA.COVER[1] ?? CA.COVER, cover) : cover;

    const alpha = seenBall ? mix(alpha0, seenBall.oneMinus(), toEye) : alpha0;
    const caDeep = CA ? THREE.smoothstep(CA.TONE[0], CA.TONE[1], U.melanin) : null;
    const red = SH ? THREE.smoothstep(SH.RED[0], SH.RED[1], a.w) : null, moist = SH ? THREE.smoothstep(SH.ROWS[0], SH.ROWS[1], place.x.sub(place.w)).oneMinus().mul(THREE.smoothstep(0.9, 1.9, place.w).oneMinus()) : null;
    const own = (fair, k) => (RM ? mix(fair, mix(float(RM.EDGE[k]), float(SH.WET_DEEP[k]), moist), rimDeep) : fair);
    const fairOf = (k) => (SH ? mix(THREE.float([SH.MEL, SH.BLOOD][k]), float(SH.WET[k]), moist) : mix(float([K.RING_MEL, K.RING_BLOOD][k][0]), float([K.RING_MEL, K.RING_BLOOD][k][1]), a.w));
    const mel =U.melanin.mul(CA ? mix(float(CA.MEL[0]), float(CA.MEL[1]), caDeep) : own(fairOf(0), 0));
    const bl = U.blood.mul(CA ? mix(float(CA.BLOOD[0]), float(CA.BLOOD[1]), caDeep) : own(fairOf(1), 1));
    let alb = texture(lut.albedo, vec2(sqrt(mel.div(K.MEL_MAX).clamp(0, 1)), sqrt(bl.div(K.BLOOD_MAX).clamp(0, 1)))).rgb;
    if (CA) alb = alb.mul(mix(THREE.vec3(...CA.TINT), THREE.vec3(...CA.TINT_DEEP), caDeep));
    if (SH) alb = mix(alb, THREE.vec3(1.05, 0.985, 0.96).mul(alb.dot(THREE.vec3(0.2126, 0.7152, 0.0722))), mix(THREE.float(SH.PALE[0]), float(SH.PALE[1]), rimDeep));
    const m = K.EYE_LIGHT ? new EyeNodeMaterial() : new HumanPhysicalNodeMaterial();

    if (K.EYE_LIGHT) m.eyeGlintNode = mix(float(1.0), float(CA ? CA.GLINT : K.EYE_LIGHT.TISSUE), toEye ? alpha.max(toEye) : alpha);

    const cav = K.RING_CAVITY && kind === 'ring' ? a.z.div(0.65).clamp(0.0, 1.0)
        .pow(mix(float(1.0), float(K.RING_CAVITY_INNER ?? 1.0), a.w.clamp(0.0, 1.0)).mul(K.RING_CAVITY)) : null;
    if (cav) {

        const least0 = RM ? mix(THREE.vec3(.41, .32, .30), THREE.vec3(...RM.THROUGH), rimDeep.mul(byWhite.oneMinus())) : THREE.vec3(.41, .32, .30);
        const least = SH ? mix(least0, THREE.vec3(1.10, 0.97, 0.90).mul(least0.dot(THREE.vec3(0.2126, 0.7152, 0.0722))), 0.8) : least0;
        const seen0 = RM ? mix(cav, a.z.div(0.65).clamp(1.0e-3, 1.0).pow(K.RING_CAVITY * RM.OPEN), inFold) : cav;
        const seen = SH ? seen0.max(place.y.max(0.0).mul(1.5).min(1.0).max(THREE.smoothstep(3.0, 0.8, place.w).mul(THREE.step(0.05, place.w))).mul(SH.OPEN).mul(inFold.oneMinus())) : seen0;
        const through=mix(least,THREE.vec3(1.),seen);
        if (RM) { const pale = THREE.smoothstep(0.7, RM.PALE_TO, place.x).oneMinus().mul(inFold).mul(RM.PALE); alb = mix(alb, THREE.vec3(1.50, 1.14, 1.05).mul(alb.dot(THREE.vec3(0.2126, 0.7152, 0.0722))), pale); }
        alb = alb.mul(through);
        if (SH) {
            const own_ = whiteBy(U).mul(THREE.vec3(...SH.WHITE)).mul(mix(THREE.vec3(...SH.TIP), THREE.vec3(...SH.ROSE), red)).mul(attribute('_rimReceiver', 'vec2').y).mul(U.scleraTint || 1.0).mul(mix(float(SH.MACHINE), float(1.0), living));
            alb = mix(alb, own_.mul(mix(THREE.float(1), THREE.float(1), red)), toEye);
        }
        if (m.eyeGlintNode) m.eyeGlintNode = m.eyeGlintNode.mul(cav);
        m.specVis = cav;
    }
    if (K.NOSE_LIGHT && globe && part && U.mouthN && U.mouthU) {
        const NL = K.NOSE_LIGHT, X = eyeAxes(U, THREE.uniform(part.name.endsWith('L') ? 1 : -1)), eye = THREE.uniform(globe.matrixWorld).mul(THREE.vec4(0, 0, 0, 1)).xyz, looks = CA ? float(NL.MOUND) : positionWorld.sub(eye).normalize().dot(X[0].mul(NL.TO[0]).add(X[2].mul(NL.TO[2]))).clamp().pow(NL.BALL[1]).mul(NL.BALL[0]);
        m.noseBack = (L, lightNode) => lidTone(U).mul(looks).mul(noseFlank(X, L, eye, lightNode));
    }
    let nrm = normalView;
    if (kind === 'ring') {

        const ng = THREE.normalViewGeometry;
        nrm = THREE.select(ng.dot(THREE.positionViewDirection).greaterThanEqual(0.0), ng, ng.negate());

        if (RM?.LEAN) { const V = THREE.positionViewDirection, c = ng.dot(V); nrm = THREE.select(c.greaterThanEqual(RM.LEAN), ng, ng.sub(V.mul(c)).normalize().mul(Math.sqrt(1 - RM.LEAN ** 2)).add(V.mul(RM.LEAN)).normalize()); }
        m.normalNode = nrm;
        if (SH && globe) {
            const from = THREE.cameraViewMatrix.mul(THREE.vec4(positionWorld.sub(THREE.uniform(globe.matrixWorld).mul(THREE.vec4(0, 0, 0, 1)).xyz), 0.0)).xyz.normalize();
            m.glintView = nrm; m.normalNode = mix(nrm, from, toEye.mul(THREE.float(SH.ROUND))).normalize(); m.lidKey = mix(float(1.0), float(K.BALL_LIGHT.KEY), toEye);
        }
    }
    if (kind === 'caruncle') {

        const pmm = positionGeometry.mul(1000.0);

        const grain = CA?.GRAIN ?? 0.30, at = (x, y, z) => mx_noise_float(pmm.add(THREE.vec3(x, y, z)).div(grain)), n = at(0, 0, 0), step = 0.25 * grain;
        alb = alb.mul(n.mul(CA?.GRAIN ? 0.10 : 0.18).add(1.0));
        flattenOnce(part, CA?.FLAT ?? 0);
        const slope = THREE.vec3(at(step, 0, 0), at(0, step, 0), at(0, 0, step)).sub(n).div(step).mul(1e-3).mul(alpha);
        nrm = bumpFromHeight(n, null, slope.mul(CA ? CA.BUMP_MM : 0.018), pmm);
        if (CA?.SPARK_MM) m.glintView = bumpFromHeight(n, null, slope.mul(CA.SPARK_MM), pmm);
        if (CA?.LIGHTS && part) {
            const P = part.geometry.attributes.position, v = new THREE.Vector3(), toNose = THREE.uniform(part.name.endsWith('L') ? -1 : 1); let read = -1;
            const second = THREE.uniform(0);
            const mid = THREE.uniform(new THREE.Vector3()).onObjectUpdate((_, node) => { if (read === P.version) return; read = P.version; node.value.set(0, 0, 0); for (let i = 0; i < P.count; i++) node.value.add(v.fromBufferAttribute(P, i)); node.value.multiplyScalar(1000 / P.count); const s = Math.sin(node.value.y * 91.7 + node.value.z * 47.3) * 43758.5453; second.value = s - Math.floor(s) < CA.SECOND ? 1 : 0; });
            const from = pmm.sub(mid), look = THREE.modelWorldMatrixInverse.mul(THREE.vec4(THREE.cameraPosition, 1.0)).xyz.mul(1000.0).sub(pmm).normalize(), at_ = THREE.vec2(from.x.sub(look.x.mul(0.35)).mul(toNose), from.y.sub(look.y.mul(0.35)));
            m.wetLights = CA.LIGHTS.map(([x, y, w, h, k], i) => at_.sub(THREE.vec2(x, y)).div(THREE.vec2(w, h)).pow2().dot(THREE.vec2(1.0)).negate().exp().mul(i ? second.mul(k) : k)).reduce((s, q) => s.add(q)).mul(alpha).mul(THREE.float(1));
        }
        m.normalNode = nrm;
    }
    m.colorNode = alb.mul(alpha);
    m.opacityNode = alpha;

    const dx = nrm.dFdx(), dy = nrm.dFdy();
    const v = dx.dot(dx).add(dy.dot(dy)).mul(2.0 * K.SAA_SIGMA2).min(K.SAA_KAPPA);

    const r = CA ? float(CA.ROUGH) : mix(float(K.TEAR_ROUGH), float(K.TISSUE_ROUGH), a.w.clamp(0.0, 1.0));
    m.roughnessNode = r.pow2().pow2().add(v).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.ior = K.TEAR_IOR;
    m.specularIntensity = 1.0;
    m.specularIntensityNode = CA && CA.COVER ? a.y.clamp(0.0, 1.0).mul(alpha) : RM ? a.y.clamp(0.0, 1.0).mul(rimEdge.mul(rimDeep).mul(RM.DRY).oneMinus()) : a.y.clamp(0.0, 1.0);
    if (SH) {
        const dull0 = toEye.mul(red.oneMinus()).mul(SH.DULL).oneMinus(), dull = seenBall ? dull0.mul(toEye.mul(seenBall).oneMinus()) : dull0;
        m.specularIntensityNode = m.specularIntensityNode.mul(dull); if (m.eyeGlintNode) m.eyeGlintNode = m.eyeGlintNode.mul(dull);
    }
    if (K.TEAR_FADE_MM) {
        const fwR = THREE.fwidth(positionGeometry.mul(1000.0)).length();
        m.specularIntensityNode = m.specularIntensityNode.mul(THREE.smoothstep(K.TEAR_FADE_MM[1], K.TEAR_FADE_MM[0], fwR));
    }
    const aoLeast = RM ? mix(float(K.RING_AO_FLOOR), float(RM.AO), rimDeep.mul(inFold.oneMinus())) : float(K.RING_AO_FLOOR);
    m.aoNode = aoLeast.add(a.z.clamp(0.0, 1.0).mul(aoLeast.oneMinus())); if (RM) m.aoNode = m.aoNode.mul(corner.mul(RM.WALLS).add(1.0));
    if (K.RIM) {
        m.behind = (L) => THREE.smoothstep(K.RIM.BEHIND[0], K.RIM.BEHIND[1], L.dot(THREE.cameraViewMatrix.mul(THREE.vec4(U.mouthN, 0.0)).xyz.normalize())).mul(corner ? corner.mul(RM.LAMP).oneMinus() : 1.0);
        const SH = K.LOOK && K.LOOK.SHOWN;
        if (SH && U.skinShown) {
            const { output, vec3, vec4, toneMappingExposure } = THREE, share = (rimDeep || caDeep || float(0.0)).mul(alpha).mul(K.RIM.SHOWN).mul(U.skinShown);
            const y = output.rgb.dot(vec3(0.2126, 0.7152, 0.0722)).max(1.0e-5), lit = y.div(alpha.max(0.25));
            const k = vec3((toneMappingExposure ? lit.mul(toneMappingExposure) : lit).div(SH.FROM)).pow(vec3(...SH.POW)).min(vec3(1.0));
            m.outputNode = vec4(mix(vec3(y), output.rgb, mix(vec3(1.0), k, share)).max(vec3(0.0)), output.a);
        }
    }
    let lift = float(K.RING_SHADOW_LIFT_MM * .001);
    const band = part?.geometry?.attributes?._ring;
    if (kind === 'ring' && band?.count === 200 && band.itemSize === 4 &&
        (part.name === 'eyering_L' || part.name === 'eyering_R')) {

        const left = part.name === 'eyering_L';
        const centre = left ? 18 : 22;
        const receiver = new Float32Array(2*band.count), EYE=RM?.SHELF?.EYE||{}, tip=((P)=>{ let c=19,far=0; for(let u=15;u<24;u++){ const x=Math.abs(P.getX(5*(left?u:(40-u)%40)+2)); if(x>far){ far=x; c=u; } } return c; })(part.geometry.attributes.position), eyeAt=(u)=>u>12&&u<30?u+19-tip:u;
        for (let i=0;i<band.count;i++) { const col=Math.floor(i/5), e=EYE[eyeAt(left ? col : (40-col)%40)]; receiver[2*i+1] = e ? e[1]+(e[2]-e[1])*(i%5)/4 : 1; }
        for (let col = centre-2; col <= centre+2; col++) {
            const r = Math.abs(col-centre);
            for (let row = 3; row <= 4; row++) {
                const i = col*5+row;
                if (band.getX(i) >= .999) receiver[2*i] = r === 2 ? .40 : 1;
            }
        }
        part.geometry.setAttribute('_rimReceiver', new THREE.BufferAttribute(receiver,2));
        const blink = THREE.uniform(0.);
        m.userData.faceControls = { [left ? 'eyeBlinkLeft' : 'eyeBlinkRight']: blink };
        m.userData.useBlinkContact = true;

        const section=new Float32Array(4*band.count), [v3,n3,s3,a3]=[0,0,0,0].map(()=>new THREE.Vector3());
        part.geometry.setAttribute('_filmSection',new THREE.BufferAttribute(section,4));
        (part.userData.wetRun=()=>{
            const {position:P,normal:N,_filmSection:S}=part.geometry.attributes;
            for(let i=0;i<band.count;i++){
                const col=Math.floor(i/5), u=(left ? col : (40-col)%40);
                n3.fromBufferAttribute(N,i); v3.fromBufferAttribute(P,(i+5)%200).sub(s3.fromBufferAttribute(P,(i+195)%200)); a3.set(1,0,0).addScaledVector(n3,-n3.x).normalize(); const across=v3.dot(s3.crossVectors(n3,a3)), run=v3.dot(a3);
                S.setXYZW(i,i%5,u>20?-Math.min(1,(u-20)/2):Math.min(1,Math.max(0,(u-3)/3),Math.max(0,(17-u)/3)),Math.atan(across/(Math.abs(run)>1e-9?run:1e-9)),EYE[eyeAt(u)]?.[0]||0);
            }
            S.needsUpdate=true;
        })();
        const film=place||attribute('_filmSection','vec4');
        if (U.mouthU) { const n = THREE.normalViewGeometry, A = THREE.cameraViewMatrix.mul(THREE.vec4(U.mouthU, 0.0)).xyz, a1 = A.sub(n.mul(A.dot(n))).normalize(); m.wetAlong = a1.mul(film.z.cos()).add(n.cross(a1).mul(film.z.sin())).normalize(); }
        const opened=THREE.smoothstep(.45,.93,blink).oneMinus();
        const run=positionGeometry.x.mul(1000), patchy=SH ? THREE.smoothstep(.40,.88,run.mul(SH.TEARS*2*Math.PI).add(run.mul(.47).add(.9).sin().mul(1.7)).sin()).mul(THREE.float(1)) : float(1);
        if(K.EYE_LIGHT)m.wetStrip=vec2(film.x,film.y.max(0).mul(opened).mul(a.y.clamp(0,1)).mul(RM ? RM.LINE : 1).mul(patchy));
        if(K.EYE_LIGHT&&SH?.GLINTS){
            const [G0,G1,G2,G3]=SH.GLINTS, w=run.mul(G3*2*Math.PI), beat=w.add(run.mul(.83).add(.7).sin().mul(1.9)).add(run.mul(2.17).sin().mul(1.3)).sin();
            m.wetGlints={ row:G1, half:float(G2), dots:THREE.smoothstep(.25,.95,beat).mul(run.mul(1.37).add(2.1).sin().mul(.45).add(.55)).mul(film.y.max(0)).mul(opened).mul(red.oneMinus()).mul(THREE.float(G0)) };
        }
        if(RM&&globe?.userData?.cornea_r_mm){
            const {modelWorldMatrixInverse,positionLocal,uniform,vec4}=THREE,{globe_mm,cornea_r_mm,limbus_d_mm}=globe.userData,R=globe_mm*.5,rc=cornea_r_mm,rl=limbus_d_mm*.5,zc=Math.sqrt(R*R-rl*rl)-Math.sqrt(rc*rc-rl*rl);
            const climb=new Float32Array(4*band.count); for(let i=0;i<band.count;i++){ const col=Math.floor(i/5),u=left?col:(40-col)%40,F=SH?.FALL?.[u-tip]; climb[4*i]=(RM.RISE[u-3]||0)*RM.WITH[i%5]; if(F)[left?F[0]:-F[0],F[1],F[2]].forEach((x,d)=>{ climb[4*i+1+d]=x*1e-3*SH.WITH[i%5]; }); }
            part.geometry.setAttribute('_lidclimb',new THREE.BufferAttribute(climb,4));
            const ballSize=uniform(0),headX=uniform(new THREE.Vector3(1,0,0)),headY=uniform(new THREE.Vector3(0,1,0)),headZ=uniform(new THREE.Vector3(0,0,1)); let turn=null;

            const rise=uniform(0).onObjectUpdate(()=>{
                if(!turn){ let o=part; while(o&&!o.userData.liningTurn)o=o.parent; turn=o?.userData.liningTurn; }
                if(part.userData.ball)ballSize.value=part.userData.ball.size; const h=globe.parent?.parent?.matrixWorld?.elements; if(h){ headX.value.set(h[0],h[1],h[2]).normalize(); headY.value.set(h[4],h[5],h[6]).normalize(); headZ.value.set(h[8],h[9],h[10]).normalize(); }
                return turn ? Math.max(0,-turn[left?'L':'R'][1]) : 0;
            });
            const to=modelWorldMatrixInverse.mul(uniform(globe.matrixWorld)),axis=to.mul(vec4(0,0,1,0)).xyz,p0=positionLocal.sub(to.mul(vec4(0,0,0,1)).xyz),side=modelWorldMatrixInverse.mul(vec4(headX,0)).xyz.normalize();
            const p=p0.add(p0.cross(side).mul(attribute('_lidclimb','vec4').x.mul(rise).mul(opened))),dir=p.normalize(),t=dir.dot(axis.normalize()).mul(zc);
            const cap=t.add(t.mul(t).add(rc*rc-zc*zc).max(0).sqrt()).max(R),high=cap.add(RM.OVER[0]).add(THREE.smoothstep(R-.05,R+.30,cap).mul(RM.OVER[1])).mul(ballSize).mul(axis.length()).mul(.001);
            let moved=p.sub(p0).add(dir.mul(high.sub(p.length()).max(0)).mul(film.y.max(0).mul(3).min(1)));
            if(SH?.FALL){ const f=attribute('_lidclimb','vec4').yzw; moved=moved.add(modelWorldMatrixInverse.mul(vec4(headX.mul(f.x).add(headY.mul(f.y)).add(headZ.mul(f.z)),0)).xyz.mul(blink.sub(.25).mul(4).clamp(0,2.7))); }
            m.afterJoints=positionLocal.add(moved.mul(THREE.step(.5,ballSize)));
        }
        const closing = THREE.smoothstep(.06,.30,blink);
        const opaque = THREE.smoothstep(.998,1.,alpha);
        const weight = attribute('_rimReceiver','vec2').x.mul(closing).mul(opaque);
        lift = mix(lift,float(.00032),weight);

        m.aoNode = m.aoNode.mul(weight.mul(-.24).add(1.));

        const nasal=THREE.smoothstep(.66,.90,a.w);
        const fold=film.x.add(a.w.oneMinus().mul(2.15));
        const edge=THREE.smoothstep(1.52,3.98,fold)
            .mul(THREE.smoothstep(.72,.99,cover)).mul(nasal)
            .mul(THREE.smoothstep(.20,.59,blink).oneMinus());
        m.colorNode=m.colorNode.mul(mix(THREE.vec3(1),SH ? THREE.vec3(.74,.67,.66) : THREE.vec3(.72,.68,.59),edge));
        m.specularIntensityNode=m.specularIntensityNode.mul(edge.mul(-.50).add(1.));
    }
    m.receivedShadowPositionNode = positionWorld.add(normalWorld.mul(lift));
    m.transparent = true;
    m.depthWrite = false;
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    m.side = THREE.DoubleSide;
    m.forceSinglePass = true;
    m.name = 'human_eye_' + kind;
    return m;
}

export const TEETH_LAB = { bleached: [81.0, -0.8, 9.0], A1: [76.5, -0.3, 14.1], A2: [73.8, 1.1, 18.2], A3: [71.7, 1.8, 20.5], 'A3.5': [68.9, 2.4, 23.0], A4: [65.4, 3.2, 23.0], B1: [75.7, -0.9, 12.8], B2: [74.2, 0.2, 18.3],
    B3: [71.0, 1.6, 23.5], B4: [69.7, 2.1, 24.6], C1: [70.8, 0.0, 13.8], C2: [69.0, 1.1, 18.3], C3: [66.4, 1.2, 18.9], C4: [61.2, 2.5, 19.3], D2: [69.7, 0.7, 13.3], D3: [68.9, 1.4, 17.2], D4: [66.9, 1.0, 19.4] };
const TEETH_AGE = [[18, 'A1', 0.2], [32, 'A2', 0], [52, 'A3', 0], [70, 'A3.5', 0], [88, 'A4', 0]];
function linOfLab([L, a, b]) {
    const y = (L + 16) / 116, f = (t) => (t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29)), X = 0.95047 * f(y + a / 500), Y = f(y), Z = 1.08883 * f(y - b / 200);
    return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((v) => Math.max(0.01, v));
}
export function teethTint(asked, age) {
    const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t); let lab = null;
    if (typeof asked === 'string') { const k = Object.keys(TEETH_LAB).find((n) => n.toLowerCase() === asked.trim().toLowerCase()); if (!k) throw new Error(`[Bestiary] human teeth '${asked}' (have: ${Object.keys(TEETH_LAB).join(', ')}; or a number of years)`); lab = TEETH_LAB[k]; }
    else {
        const y = Number.isFinite(asked) ? asked : age; if (y == null || !Number.isFinite(+y)) return [1, 1, 1];
        const at = TEETH_AGE.map(([a, n, on], i) => [a, on ? mix(TEETH_LAB[n], TEETH_LAB[TEETH_AGE[i + 1][1]], on) : TEETH_LAB[n]]), k = at.findIndex(([a]) => a >= y);
        lab = k < 0 ? at.at(-1)[1] : k === 0 ? at[0][1] : mix(at[k - 1][1], at[k][1], (y - at[k - 1][0]) / (at[k][0] - at[k - 1][0]));
    }
    const c = linOfLab(lab), r = linOfLab(TEETH_LAB.A2); return c.map((v, i) => v / r[i]);
}

const PUPIL_LIFE = 0.05;
export function pupilAt(asked, age) { if (asked != null) return Math.min(8, Math.max(2, +asked)); const d = 3.6, y = Math.min(90, Math.max(20, Number(age) || 28.58)); return Math.max(2, d + (y - 28.58) * (0.02132 - 0.009562 * d)); }
export function setPupil(U, asked, age) { if (!U.pupilAsked) return; U.pupilAsked.mm = asked ?? null; U.pupil.value = pupilAt(asked, age ?? U.skinWrA?.age ?? null); }
function pupilUnrest(U) { const s = (w, p) => U.t.mul(w).add(p).sin(); return s(0.7, 0.3).mul(0.5).add(s(1.45, 1.9).mul(0.35)).add(s(2.6, 4.1).mul(0.15)).mul(PUPIL_LIFE).add(1.0); }

export function setTeeth(U, asked, age) { if (!U.teethTint) return; const tint = teethTint(asked ?? null, age ?? U.skinWrA?.age ?? U.teeth.age); U.teeth.asked = asked ?? null; U.teethTint.value.setRGB(...tint); }
export function mouthMaterial(src, U, lut, kind, geom = null, jaw = -1) {
    const { vec2, float, texture, sqrt } = THREE;
    const m = new HumanPhysicalNodeMaterial();

    const MS = !!(src && src.map);
    const MA = !!(geom && geom.attributes && geom.attributes._mouth);
    if (MS) { src.map.anisotropy = K.ANISOTROPY; }
    const tex = MS ? texture(src.map, THREE.uv()).rgb : null;
    if (kind === 'teeth') {
        m.colorNode = MS ? tex : THREE.vec3(0.62, 0.56, 0.43);
        if (U.teethTint) m.colorNode = m.colorNode.mul(U.teethTint);
        m.roughnessNode = float(K.MOUTH.TEETH_ROUGH ?? 0.22);
        m.ior = 1.62;
    } else {

        const T_ = kind === 'gums' ? K.MOUTH.GUMS : K.MOUTH.TONGUE;
        const mel = U.melanin.mul(T_.mel);
        const bl = U.blood.mul(T_.blood);
        const alb = texture(lut.albedo, vec2(sqrt(mel.div(K.MEL_MAX).clamp(0, 1)),
            sqrt(bl.div(K.BLOOD_MAX).clamp(0, 1)))).rgb;
        m.colorNode = MS ? alb.mul(tex.div(0.2140)) : alb;
        m.roughnessNode = float(T_.rough);
        if (T_.spec !== undefined) m.specularIntensity = T_.spec;
        m.wrapRGB = T_.wrap;
        m.ior = 1.38;
    }

    const crev = MA ? THREE.attribute('_mouth', 'vec4').x.clamp(0.0, 1.0).mul(0.75).add(0.25) : float(1.0);
    const vis = apertureVisibility(U, THREE.positionWorld, THREE.normalWorld.normalize(),
        kind === 'teeth' ? (K.MOUTH.TEETH_FLOOR_M || null) : null);
    m.aoNode = crev.mul(vis);
    if (kind==='gums' && MA) {

        const d=U.mouthC.sub(THREE.positionWorld);
        const aperture=THREE.smoothstep(.001,.003,U.mouthAB.y).mul(U.mouthOn);
        const labial=THREE.smoothstep(.011,.022,d.dot(U.mouthN)).oneMinus()
            .mul(THREE.smoothstep(.014,.025,d.dot(U.mouthU).abs()).oneMinus())
            .mul(THREE.smoothstep(.02,.55,THREE.normalWorld.dot(U.mouthN)));
        const gum=labial.mul(aperture);
        m.aoNode=THREE.mix(m.aoNode,m.aoNode.max(.001).pow(.51),gum.mul(.75));
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(1.14,1.19,1.12),gum));
    }
    let lowerShade=null;
    if (kind==='teeth' && MA) {

        const d=U.mouthC.sub(THREE.positionWorld);
        const window=U.mouthOn.mul(THREE.smoothstep(.0005,.0017,U.mouthAB.y));
        const close=window.mul(THREE.smoothstep(.012,.024,d.dot(U.mouthN)).oneMinus())
            .mul(THREE.smoothstep(.020,.026,d.dot(U.mouthU).abs()).oneMinus());
        m.aoNode=vis.mul(THREE.mix(crev,crev.sqrt(),close));
        const side=THREE.smoothstep(.004,.013,d.dot(U.mouthU).abs());

        const labial=THREE.smoothstep(.05,.72,THREE.normalWorld.dot(U.mouthN));
        const diffuse=THREE.smoothstep(.0012,.0042,U.mouthAB.y)
            .mul(THREE.smoothstep(.014,.022,d.dot(U.mouthU).abs()).oneMinus())
            .mul(close).mul(labial).mul(crev.sqrt());

        const crown=THREE.attribute('_mouth','vec4');
        const neck=THREE.smoothstep(.33,.93,crown.z).mul(close);

        const wet=THREE.smoothstep(.06,.48,crown.x).mul(THREE.smoothstep(.49,.92,crown.z).oneMinus()).mul(close);

        const mm=THREE.positionGeometry.mul(1000.);
        const tooth=mm.x.mul(mm.x.mul(mm.x).mul(.00069).add(1.));
        const z=crown.z;
        const ridge=THREE.mx_noise_float(THREE.vec3(tooth.mul(.94),z.mul(2.4),mm.z.mul(.30)));
        const flank=THREE.mx_noise_float(THREE.vec3(tooth.mul(.43),z.mul(1.8),mm.z.mul(.18)));
        const bodyMask=THREE.smoothstep(.11,.74,crown.x)
            .mul(THREE.smoothstep(.50,.78,z).oneMinus())
            .mul(THREE.smoothstep(.0,.12,z))
            .mul(THREE.smoothstep(15.,22.,mm.x.abs()).oneMinus());
        const mmHeight=flank.mul(.053).add(ridge.mul(.014)).mul(bodyMask);
        const facing=THREE.normalViewGeometry;
        const surface=bumpFromHeight(mmHeight.mul(.001),facing);
        const span=mm.dFdx().length().max(mm.dFdy().length());
        const detail=THREE.smoothstep(.10,.54,span).oneMinus().mul(wet);
        m.normalNode=THREE.mix(facing,surface,detail).normalize();
        const gloss=flank.mul(.039).add(.165);
        m.roughnessNode=THREE.mix(m.roughnessNode,gloss,detail);

        const enamel=bodyMask.mul(wet).mul(flank.mul(.032).add(.055));
        m.colorNode=m.colorNode.mul(THREE.vec3(1.).add(THREE.vec3(1.,.88,.68).mul(enamel)));
        const warm=THREE.smoothstep(.27,.78,crown.z).mul(wet);
        const cool=THREE.smoothstep(.0,.30,crown.z).oneMinus().mul(crown.w).mul(close);
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(1.052,1.008,.956),warm))
            .mul(THREE.mix(THREE.vec3(1.),THREE.vec3(.955,.987,1.077),cool));
        const line=THREE.smoothstep(.62,.98,crown.z).mul(close);
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(.86,.66,.61),neck));
        m.aoNode=m.aoNode.mul(THREE.mix(float(1.),float(.34),line));

        const archX=mm.x.abs();
        const canine=THREE.smoothstep(11.,16.,archX).mul(THREE.smoothstep(18.,22.,archX).oneMinus());
        const collar=THREE.smoothstep(.225,.67,crown.z);
        const shoulder=collar.mul(.82).add(canine.mul(.23)).mul(close).clamp();
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(.968,.898,.803),shoulder));
        const under=THREE.smoothstep(.34,.67,crown.z).mul(close);
        m.aoNode=m.aoNode.mul(under.mul(-.24).add(1.));
        const body=side.mul(.50).add(.075);

        if (jaw>=0 && geom.attributes.skinIndex && geom.attributes.skinWeight) {
            const joint=THREE.attribute('skinIndex','uvec4').x;
            const held=THREE.attribute('skinWeight','vec4').x;
            const low=THREE.varying(THREE.select(joint.equal(THREE.uint(jaw)),held,float(0.)));
            const open=THREE.smoothstep(.007,.017,U.mouthAB.y);
            const depth=THREE.smoothstep(.002,.015,d.dot(U.mouthN));
            const tucked=depth.mul(.31).add(side.mul(.22)).add(.66).min(1.);
            lowerShade=window.mul(low).mul(tucked).mul(open.mul(.58).oneMinus());
            m.aoNode=m.aoNode.mul(lowerShade.mul(.39).oneMinus());
            m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(.98,.90,.88),lowerShade));
        }
        const weight=body.add(crev.oneMinus().mul(.5)).mul(close).mul(lowerShade?lowerShade.mul(.75).oneMinus():float(1.));
        m.enamelBounce=THREE.vec3(1.).add(THREE.vec3(1.,.94,.90).mul(weight));
        const top=lowerShade?lowerShade.mul(1.55).oneMinus().clamp():float(1.);

        const near=THREE.smoothstep(.009,.017,d.dot(U.mouthN)).oneMinus();
        const arch=THREE.smoothstep(.009,.018,d.dot(U.mouthU).abs()).oneMinus();
        const core=THREE.smoothstep(.0003,.0042,U.mouthAB.y);
        const axis=THREE.cameraViewMatrix.mul(THREE.vec4(U.mouthN,0.)).xyz;
        const tint=THREE.vec3(.94,.988,1.06);
        m.crownLight={gate:diffuse.mul(top), wet, spread:L=>apertureDirect(U,L,true,.0038),
            returnLight:L=>THREE.smoothstep(.02,.78,axis.dot(L)).mul(near).mul(core)
                .mul(arch.mul(.63).add(.37)).mul(tint)};

        const clear=diffuse.mul(top).mul(near).mul(THREE.smoothstep(.54,.90,crown.z).oneMinus());
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(1.09,1.18,1.31),clear));

        m.aoNode=m.aoNode.mul(THREE.mix(float(1.),float(1.24),under.mul(diffuse).mul(top))).min(1.);
        const far=THREE.smoothstep(.017,.038,d.dot(U.mouthN)).mul(window);
        m.aoNode=m.aoNode.mul(THREE.mix(float(1.),float(.17),far));
        m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(1.,.81,.85),far));
    }
    const roughK = kind === 'teeth' ? (K.MOUTH.TEETH_ROUGH ?? 0.22) : (kind === 'gums' ? K.MOUTH.GUMS.rough : K.MOUTH.TONGUE.rough);
    m.specVis = apertureSpecVis(U, THREE.positionWorld, THREE.normalWorld.normalize(), roughK);

    const DP = kind === 'teeth' ? K.MOUTH.TEETH_DEEP : K.MOUTH.TISSUE_DEEP;
    let deepDirect = null;
    if (DP) {
        const dP = U.mouthC.sub(THREE.positionWorld);
        let dT = THREE.smoothstep(DP.M[0], DP.M[1], dP.dot(U.mouthN));
        if (DP.SIDE) dT = dT.max(THREE.smoothstep(DP.SIDE[0], DP.SIDE[1], dP.dot(U.mouthU).abs().div(U.mouthAB.x.max(1.0e-4))));
        dT = dT.mul(U.mouthOn);
        if (DP.tint) m.colorNode = m.colorNode.mul(THREE.mix(THREE.vec3(1.0), THREE.vec3(...DP.tint), dT));
        if (kind==='teeth' && MA && MS) {
            const row=THREE.attribute('_mouth','vec4');

            const edge=row.z.div(.22).oneMinus().clamp().pow(1.5).mul(row.w);
            const neck=row.z.sub(.62).div(.38).clamp();
            const face=edge.oneMinus().mul(neck.oneMinus()).mul(dT.oneMinus())
                .mul(THREE.smoothstep(.12,.75,row.x)).mul(U.mouthOn);
            m.colorNode=m.colorNode.mul(THREE.mix(THREE.vec3(1.),THREE.vec3(1.0584,1.1096,1.1651),face));
        }
        if (DP.ambient != null) m.aoNode = m.aoNode.mul(THREE.mix(float(1.0), float(DP.ambient), dT));
        deepDirect = THREE.mix(float(1.0), THREE.mix(float(DP.front ?? 1.0), float(DP.direct), dT), U.mouthOn);
    }
    m.mouthDirectFn = (L) => (deepDirect ? apertureDirect(U, L).mul(deepDirect) : apertureDirect(U, L));

    m.tissueScatter = !!K.MOUTH.TISSUE_SCATTER;
    if(K.MOUTH.ON && MA) {
        const tint=kind==='teeth'?THREE.vec3(.031,.016,.012):THREE.vec3(.060,.035,.029);
        m.oralReturn=oralReturn(U,m.aoNode,tint).mul(crev.sqrt());
    }
    if (kind==='teeth') m.mouthDirectFn = (L) => {
        const through=apertureDirect(U,L,true).mul(deepDirect||1.);
        if (!lowerShade) return through;
        const vertical=U.mouthN.cross(U.mouthU);
        const up=THREE.cameraViewMatrix.mul(THREE.vec4(vertical,0.)).xyz.normalize();
        const high=THREE.smoothstep(-.20,.44,L.dot(up));
        return through.mul(lowerShade.mul(high.mul(.45).add(.33)).oneMinus());
    };
    if (K.MOUTH.DEBUG === 'vis') { m.colorNode = THREE.vec3(0.0); m.emissiveNode = THREE.vec3(vis); }
    m.metalnessNode = float(0.0);
    m.name = 'human_' + kind;
    return m;
}

export function* materialSteps(obj, U, lut, opts = {}) {
    if (obj.material?.userData?.bestiary === 'human_skin') {
        if (due(3)) yield;
        if (K.MOUTH && obj.isSkinnedMesh) markMouthSock(obj);
        if (due(1)) yield;
        yield* ownPictures(U, obj);
        if (due(1)) yield;
        if (obj.geometry) mmPerUV(obj.geometry);
    }
    if (due(5)) yield;

    const { eyeParts = K.EYE_PARTS, ...o } = opts;
    K.EYE_PARTS = eyeParts;
    return humanMaterial(obj, U, lut, o);
}
export function humanMaterial(obj, U, lut, opts = {}) {
    const key = obj.material?.userData?.bestiary || '';

    if (key === 'human_skin') {
        if (K.MOUTH && obj.isSkinnedMesh) {
            const k = markMouthSock(obj);
            if (k > 0) console.log(`[human_skin] ${obj.name}: the mouth sock's UV islands, ${k} vertices`);
        }
        return skinMaterial(obj.material, U, lut, { ...opts, geometry: obj.geometry });
    }
    if (key === 'human_eye') {
        let n = obj, ex = null;
        while (n && !ex) { ex = n.userData?.globe_mm ? n.userData : null; n = n.parent; }
        const side = (ex && ex.eye_side) || (obj.name.endsWith('R') ? 'R' : 'L');
        return eyeMaterial(obj.material, U, side, ex || { globe_mm: 24.156, cornea_r_mm: 7.8, limbus_d_mm: 11.71,
            iris_z_mm: 10.2 });
    }
    if (key === 'human_eye_shell') return eyeShellMaterial(U,U.globeNodes?.[obj.name.slice(-1)]);
    if (key === 'human_eye_ring') return eyeRingMaterial(U, lut, obj.name.startsWith('caruncle') ? 'caruncle' : 'ring', obj, U.globeNodes?.[obj.name.slice(-1)]);
    if (key === 'human_teeth') return mouthMaterial(obj.material, U, lut, 'teeth', obj.geometry, obj.skeleton?.bones.findIndex(o=>o.name==='jaw') ?? -1);
    if (key === 'human_gums') return mouthMaterial(obj.material, U, lut, 'gums', obj.geometry);
    if (key === 'human_tongue') return mouthMaterial(obj.material, U, lut, 'tongue', obj.geometry);
    return obj.material;
}
