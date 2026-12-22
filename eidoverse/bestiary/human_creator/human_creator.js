import { bindHumanPreview } from './previewFactory.js';
import { createHuman, HUMAN_SLOTS } from './human.js';
import { IDENTITY_SLOTS } from './human_identity.js';
import { eyeLight } from './human_skin.js';

export { randomPerson } from './human_people.js';
export const { createHumanCandidate, portraitWindow } = bindHumanPreview({
    createHuman, HUMAN_SLOTS, IDENTITY_SLOTS, eyeLight,
    base: sex => `work/bestiary/human_creator/face2/assets201/human_${sex}.glb`,
    skinSource: sex => `work/bestiary/human_creator/skin5/fold535/skin_maps_${sex}.skm`,
    steadyCrop: true
});
