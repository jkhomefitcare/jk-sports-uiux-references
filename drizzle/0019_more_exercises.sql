-- Expanded exercise library: 38 more exercises across Warmup, Mobility,
-- Pushup, Strength, Rehab, Balance (new), Breathing and Cool-down (new),
-- each with a generated start->end illustration in public/exercises/.
-- Applied to Supabase (jk-sports); idempotent (ON CONFLICT slug DO NOTHING).
-- NOTE: deploy the SVG assets (commit containing public/exercises/*.svg)
-- BEFORE applying this file so media_url targets never 404.

INSERT INTO "exercises" ("name","slug","category","subcategory","target_areas","description","cues","common_errors","difficulty","media_url") VALUES
-- Warmup
('Jumping Jacks','jumping-jacks','Warmup','General','{Legs,Cardio,Shoulders}','Stand tall, jump feet out while arms sweep overhead, then back.','Land softly on forefeet, arms straight overhead','Landing heavily on heels, bending forward','beginner','/exercises/jumping-jacks.svg'),
('Shoulder Shrugs','shoulder-shrugs','Warmup','Shoulder','{Trapezius,Shoulders}','Lift both shoulders up toward ears, hold, then drop.','Shrug straight up, pause on top, drop slowly','Rolling the shoulders, tilting the head','beginner','/exercises/shoulder-shrugs.svg'),
('Torso Twists','torso-twists','Warmup','Trunk','{Obliques,Spine}','Rotate the upper body side to side with feet planted.','Hips face forward, rotate from the ribs, relaxed arms','Twisting from the hips, bouncing','beginner','/exercises/torso-twists.svg'),
('Wrist Circles','wrist-circles','Warmup','Wrist','{Forearms,Wrists}','Extend one arm forward and circle the hand both directions.','Small smooth circles, elbow still','Moving the whole forearm instead of the wrist','beginner','/exercises/wrist-circles.svg'),
-- Mobility
('Chest Opener','chest-opener','Mobility','Chest','{Chest,Shoulders}','Clasp hands behind the back, squeeze shoulder blades, lift hands slightly.','Chest tall, squeeze blades together, gentle stretch','Leaning forward, pulling hard on the neck','beginner','/exercises/chest-opener.svg'),
('Cross-Body Shoulder Stretch','cross-body-shoulder-stretch','Mobility','Shoulder','{Rear Deltoid,Upper Back}','Pull one straight arm across the chest with the other hand.','Keep arm straight at shoulder height, shoulder down','Shrugging the stretching shoulder up','beginner','/exercises/cross-body-shoulder-stretch.svg'),
('Seated Hamstring Stretch','seated-hamstring-stretch','Mobility','Hamstring','{Hamstrings,Calves}','Sit with one leg extended, hinge forward reaching toes.','Hinge at hips, flat back, reach to toes','Rounding the lower back, bending the extended knee','beginner','/exercises/seated-hamstring-stretch.svg'),
('Standing Calf Stretch','standing-calf-stretch','Mobility','Calf','{Calves}','Hands on wall, staggered stance, press back heel down.','Back leg straight, heel down, hips square to wall','Bending the back knee, lifting the heel','beginner','/exercises/standing-calf-stretch.svg'),
('Child''s Pose','childs-pose','Mobility','Back','{Back,Hips,Shoulders}','Kneel, sit hips to heels, fold forward arms reaching ahead.','Breathe into the back, arms long, forehead down','Lifting hips off heels, shrugging shoulders','beginner','/exercises/childs-pose.svg'),
-- Pushup progression
('Decline Push-up','decline-pushup','Pushup','Decline','{Chest,Shoulders,Triceps}','Feet elevated on a chair, hands on floor, lower chest.','Body straight line heels to head, elbows 45 degrees','Hips sagging or piking up','advanced','/exercises/decline-pushup.svg'),
('Pike Push-up','pike-pushup','Pushup','Pike','{Shoulders,Triceps,Upper Chest}','Hands and feet on floor, hips high in inverted V, lower head between hands.','Hips high, head to floor between hands, straight legs','Sagging hips, bending legs','intermediate','/exercises/pike-pushup.svg'),
-- Strength
('Forearm Plank','forearm-plank','Strength','Core','{Core,Shoulders}','Hold a straight line supported on forearms and toes.','Elbows under shoulders, ribcage down, squeeze glutes','Hips sagging, holding breath, neck craned','intermediate','/exercises/forearm-plank.svg'),
('Side Plank','side-plank','Strength','Core','{Obliques,Core,Shoulders}','Support on one forearm, body straight sideways, top arm up.','Forearm flat, stack hips, reach top arm to ceiling','Hips dropping to floor, rolling forward','intermediate','/exercises/side-plank.svg'),
('Dead Bug','dead-bug','Strength','Core','{Core,Deep Abdominals}','Supine, arms up, hips and knees at 90 degrees; extend opposite arm and leg.','Low back pressed to floor throughout, slow exhale','Arching the lower back, moving too fast','beginner','/exercises/dead-bug.svg'),
('Reverse Lunge','reverse-lunge','Strength','Lunge','{Glutes,Quads,Hamstrings}','Step one leg back, lower into lunge, front shin vertical.','Torso tall, front knee over ankle, back knee hovers','Front knee caving in, leaning forward','beginner','/exercises/reverse-lunge.svg'),
('Sumo Squat','sumo-squat','Strength','Squat','{Glutes,Inner Thighs,Quads}','Wide stance toes out, sit down between heels.','Knees track over toes, chest tall','Knees collapsing inward, heels lifting','beginner','/exercises/sumo-squat.svg'),
('Step-Up','step-up','Strength','Functional','{Quads,Glutes,Calves}','Step one foot onto a sturdy step, drive through heel to stand tall.','Whole foot on step, knee over toes, stand tall','Pushing off the floor leg, knee caving in','beginner','/exercises/step-up.svg'),
('Standing Calf Raise','standing-calf-raise','Strength','Calf','{Calves}','Rise onto toes as high as possible, pause, lower slowly.','Straight knees, full height every rep','Bouncing, half reps','beginner','/exercises/standing-calf-raise.svg'),
('Chair Dips','chair-dips','Strength','Triceps','{Triceps,Chest,Shoulders}','Hands on chair seat behind, lower body by bending elbows, press back up.','Close to chair, elbows point back, chest tall','Shrugging shoulders to ears, partial range','intermediate','/exercises/chair-dips.svg'),
('Superman','superman','Strength','Back','{Lower Back,Glutes}','Prone, lift opposite arm and leg, hold.','Lift arm and opposite leg, neck neutral','Craning neck, holding breath, bending knees','beginner','/exercises/superman.svg'),
('Wall Sit','wall-sit','Strength','Isometric','{Quads,Glutes}','Back flat on wall, slide down to knees at 90 degrees, hold.','Thighs parallel, knees over ankles, breathe','Holding breath, sliding too low, knees caving','beginner','/exercises/wall-sit.svg'),
-- Rehab
('Quad Set','quad-set','Rehab','Knee','{Quads}','Supine with towel under knee, press knee down tightening thigh.','Push knee into towel, thigh tightens, hold 5s','Lifting foot, holding breath','beginner','/exercises/quad-set.svg'),
('Heel Slide','heel-slide','Rehab','Knee','{Quads,Hamstrings}','Supine, slide heel toward body bending knee, then slide back.','Smooth slide, foot stays on floor','Lifting foot off floor, forcing range','beginner','/exercises/heel-slide.svg'),
('Straight Leg Raise','straight-leg-raise','Rehab','Hip','{Quads,Hip Flexors}','Supine, one leg bent foot flat, raise other straight leg to knee height.','Straight knee, tighten thigh before lifting','Bending the lifting knee, arching back','beginner','/exercises/straight-leg-raise.svg'),
('Clamshell','clamshell','Rehab','Hip','{Glutes,Hip Stabilizers}','Side-lying knees bent feet together, open top knee like a clamshell.','Feet stay touching, hips stacked, slow open','Rolling the top hip back, feet separating','beginner','/exercises/clamshell.svg'),
('Standing Hip Abduction','standing-hip-abduction','Rehab','Hip','{Glutes,Outer Thigh}','Hold support, lift one leg out to the side straight.','Toe forward, lift from outer hip, no lean','Leaning trunk away, swinging leg','beginner','/exercises/standing-hip-abduction.svg'),
('Chin Tuck','chin-tuck','Rehab','Neck','{Deep Neck Flexors}','Seated tall, glide chin straight back making a double chin.','Move head straight back, eyes forward','Tilting head down, looking at ceiling','beginner','/exercises/chin-tuck.svg'),
('Pelvic Tilt','pelvic-tilt','Rehab','Back','{Deep Core,Lower Back}','Supine knees bent, flatten low back into floor then release.','Small movement, exhale as you flatten','Pushing through heels, holding breath','beginner','/exercises/pelvic-tilt.svg'),
('Wall Slide','wall-slide','Rehab','Shoulder','{Shoulders,Upper Back}','Back to wall, slide arms up overhead then down like snow angel.','Forearms and back of hands keep wall contact','Arching low back off wall, shrugging','beginner','/exercises/wall-slide.svg'),
-- Balance (new category)
('Single-Leg Stand','single-leg-stand','Balance','Static','{Ankles,Hips,Core}','Stand on one leg arms out, other foot lifted.','Soft knee on standing leg, eyes forward','Holding furniture with death grip, looking down','beginner','/exercises/single-leg-stand.svg'),
('Tandem Stand','tandem-stand','Balance','Static','{Ankles,Core}','Heel of front foot touches toes of back foot in a line.','Arms out, gaze forward, near wall for safety','Feet apart, wobbling without recovery steps','beginner','/exercises/tandem-stand.svg'),
('Heel-to-Toe Walk','heel-toe-walk','Balance','Dynamic','{Ankles,Calves,Core}','Walk in a straight line placing heel to toe each step.','Slow steps, eyes ahead, arms slightly out','Looking down at feet, rushing','beginner','/exercises/heel-toe-walk.svg'),
-- Breathing
('Diaphragmatic Breathing','diaphragmatic-breathing','Breathing','Diaphragm','{Diaphragm}','Supine knees bent, one hand on belly one on chest, breathe belly up.','Belly rises under hand, chest stays quiet','Chest breathing only, shoulders lifting','beginner','/exercises/diaphragmatic-breathing.svg'),
('Box Breathing','box-breathing','Breathing','Pranayama','{Diaphragm,Focus}','Seated, inhale 4, hold 4, exhale 4, hold 4 tracing a box.','Slow nasal breaths, shoulders down','Rushing counts, breathing through mouth','beginner','/exercises/box-breathing.svg'),
('Pursed-Lip Breathing','pursed-lip-breathing','Breathing','Diaphragm','{Diaphragm}','Seated leaning slightly forward, inhale nose, exhale slowly through pursed lips.','Exhale twice as long as inhale, lips pursed','Blowing hard, shoulders rising','beginner','/exercises/pursed-lip-breathing.svg'),
-- Cool-down (new category)
('Standing Forward Fold','standing-forward-fold','Cool-down','Hamstring','{Hamstrings,Back,Calves}','Hinge at hips folding forward arms hanging.','Soft knees, hang heavy, breathe into back','Bending knees deeply, forcing reach','beginner','/exercises/standing-forward-fold.svg'),
('Neck Side Stretch','neck-side-stretch','Cool-down','Neck','{Neck,Trapezius}','Tilt ear toward shoulder, opposite arm reaches down.','Gentle tilt, opposite shoulder drops','Pulling head with hand forcefully','beginner','/exercises/neck-side-stretch.svg'),
('Cobra Stretch','cobra-stretch','Cool-down','Back','{Lower Back,Chest}','Prone, press chest up on bent arms into gentle back extension.','Elbows tucked, shoulders away from ears','Locking elbows, crunching low back','beginner','/exercises/cobra-stretch.svg')
ON CONFLICT ("slug") DO NOTHING;
