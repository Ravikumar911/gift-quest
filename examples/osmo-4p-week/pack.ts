// Unofficial sample pack in original wording. Not DJI documentation. See NOTICE.
import type { ContentPack, Video } from "../../src/lib/content";

const BEGINNER: Video = { id: "Owh5Gzt3TWk", title: "DJI Osmo Pocket 4P Beginner's Guide & Best Settings", by: "MountMedia" };
const TUTORIAL: Video = { id: "T4bJKeAM0ag", title: "DJI OSMO POCKET 4P Tutorial: Beginner's Guide and How to Use", by: "Otto Julian" };
const CINEMATIC: Video = { id: "dKkq6GeBWxs", title: "How to Film Your Day Cinematically with Osmo Pocket 4P", by: "Brandon Li" };
const AIR: Video = { id: "WOQ-9_5h6-8", title: "DJI Osmo Pocket 4P Beginners Guide", by: "Air Photography" };

const chapter = (start: number, note: string): Video => ({ ...BEGINNER, start, note });

export const pack = {
  heading: "Your Pocket 4P quests",
  description: "Eight little camera quests with the Osmo Pocket 4P",
  quizRank: "Pocket Pro",

  quests: [
    {
      id: "q1-unbox", day: 0, name: "Unboxer", points: 10, boss: false, emoji: "📦",
      brief: "Your first 10 to 20 seconds, filmed at home. Wave hello to the new camera!", length: { min: 10, max: 20 },
      lesson: {
        title: "Hello, 4P",
        vibe: "Today is easy. Hit record and enjoy yourself.",
        steps: [
          "Charge the camera. Get DJI Mimo on your phone and activate the 4P in it. You only do this once.",
          "Give the Shutter/Record button one press to wake the camera up.",
          "Stay in Follow, the gimbal mode it starts in. Your shot stays level while you move around.",
          "Record 10 to 20 seconds of a cosy corner at home. Press the button again to stop.",
          "In DJI Mimo, open the album, save the clip to your phone and upload it here.",
        ],
        tips: [
          "Hold your arms in close and walk slowly. Leave the rest to the gimbal.",
          "Wait a slow count of one before you move, and again after you stop. Calm edges are easy to edit.",
        ],
        videos: [chapter(28, "Setup before first use"), TUTORIAL],
      },
      quiz: [
        { q: "What turns the 4P on?", options: ["Holding down the Zoom button", "One press of the Shutter/Record button", "Swiping up on the screen"], answer: 1, why: "Shutter/Record doubles as the power button. Tap it to start the camera, and hold it down to shut it off." },
        { q: "Which gimbal mode keeps your horizon flat as you walk?", options: ["Follow", "FPV", "Spin"], answer: 0, why: "In Follow, the default, the camera turns with your hand but won't let the horizon tip." },
        { q: "How do you get a clip from the 4P onto your phone?", options: ["Share it over Bluetooth", "Download it from the album in DJI Mimo", "Email it to yourself"], answer: 1, why: "The album in DJI Mimo has a download button. It copies the clip to your gallery, and you upload from there." },
      ],
    },
    {
      id: "q2-zoom", day: 1, name: "Two Lenses", points: 10, boss: false, emoji: "🔭",
      brief: "One subject, two looks. Film it wide, then film it at 3x.",
      lesson: {
        title: "Wide and close from one spot",
        vibe: "There are two cameras on your 4P. You get to try both today.",
        steps: [
          "Choose one subject, like a plant, a lamp or a mug.",
          "Plant your feet and film 3 or 4 seconds at 1x. That's the wide camera.",
          "Keep your feet where they are, tap the Zoom button once to get 3x, and film again.",
          "Keep tapping Zoom to step through 6x and back to 1x. Put both looks in one clip, or shoot two and upload your favourite.",
        ],
        tips: [
          "Compare the two. At 3x the subject seems nearer and the background turns soft, which reads as cinematic.",
          "Tap again for 6x if you're curious. It's digital zoom, so 3x stays sharper.",
        ],
        videos: [chapter(434, "The two lenses & how to zoom")],
      },
      quiz: [
        { q: "What does one press of the Zoom button do?", options: ["Jumps to 3x", "Snaps a photo", "Goes to 2x"], answer: 0, why: "The first press gives 3x and the second gives 6x. One more lands you back on 1x." },
        { q: "Which lens blurs the background and brings the subject closer?", options: ["1x wide", "3x"], answer: 1, why: "The 3x view flattens distance, so the background looks nearer and softer and your subject pops." },
        { q: "What should you keep fixed while you switch lenses?", options: ["Where you stand", "The zoom level", "The time of day"], answer: 0, why: "If only the lens changes, any difference you see comes from 1x versus 3x." },
      ],
    },
    {
      id: "q3-voice", day: 2, name: "Mic Magic", points: 10, boss: false, emoji: "🎙️",
      brief: "Talk to the camera for about 20 seconds with the Mic Mini 2 clipped on.", length: { min: 15, max: 25 },
      lesson: {
        title: "Talk to the camera with the Mic Mini 2",
        vibe: "Your voice is the main event today. Clear sound makes any clip feel polished.",
        steps: [
          "Turn on the Mic Mini 2 transmitter.",
          "Open the Control Center on the 4P with a swipe down, choose Wireless Microphone and do what the screen asks. A volume meter at the top means the link worked.",
          "Clip the mic to your top, roughly a hand's width under your chin.",
          "Press the joystick three times and the camera turns around to look at you.",
          "Chat for about 20 seconds. Introduce yourself and share your filming plans for the week!",
        ],
        tips: [
          "You only pair once. Next time, the mic links up again by itself.",
          "Look for an audio backup option in the mic settings. See DJI's manual for what it records.",
          "Turn towards a window. Natural light on your skin looks better than any filter.",
        ],
        videos: [chapter(1765, "How to connect and use a DJI Mic")],
      },
      quiz: [
        { q: "Which menu on the camera links up the Mic Mini 2?", options: ["Your phone's settings app", "Swipe down, then tap Wireless Microphone", "Press Shutter five times"], answer: 1, why: "It lives in the Control Center. Swipe down, choose Wireless Microphone and follow the pairing prompts." },
        { q: "How do you turn the camera around to face you?", options: ["Three presses on the joystick", "Give the camera a shake", "Press Zoom twice"], answer: 0, why: "Three joystick presses flip it to selfie view. Do the same again to face forward." },
        { q: "Where should the mic go?", options: ["Right on the edge of your collar", "Roughly a hand's width under your chin", "On the camera handle"], answer: 1, why: "Any closer and you hear every breath. Any further and your voice sounds thin." },
      ],
    },
    {
      id: "q4-first-clip", day: 3, name: "First Clip", points: 25, boss: true, emoji: "🎬",
      brief: "A 30-second vertical video that mixes at least two shot types.", length: { min: 25, max: 35 },
      lesson: {
        title: "Boss: your first short video",
        vibe: "Two kinds of shot are enough to tell a story. You can do this!",
        steps: [
          "Switch orientation to Portrait so you film a tall 9:16 frame.",
          "Sketch out 4 to 6 mini shots. Each one only needs 3 to 6 seconds.",
          "Shot type 1 is a 1x wide that sets the scene.",
          "Shot type 2 is a 3x close-up of one detail. Hands, a pattern or someone's eyes all work.",
          "For a bonus, add a moving shot by stepping slowly towards your subject.",
          "Cut and stitch the shots together in DJI Mimo or any editing app. Land near 30 seconds and upload the result.",
        ],
        tips: [
          "A wide, a close-up, then another wide is an easy order to start with.",
          "Don't stop recording the instant a shot looks done. The edit needs spare seconds.",
        ],
        videos: [CINEMATIC],
      },
      quiz: [
        { q: "What gets a clip ready for vertical video apps?", options: ["Portrait (vertical) orientation", "Landscape orientation", "Slow motion"], answer: 0, why: "Portrait orientation records the tall 9:16 shape those apps use." },
        { q: "Which pair of shots always works well together?", options: ["A wide at 1x and a close detail at 3x", "Two wide shots", "Two selfies"], answer: 0, why: "One sets the place and the other points at the thing you care about. Switching between them keeps a short video easy to follow." },
        { q: "About how long should each small clip run?", options: ["1 second", "3 to 6 seconds", "30 seconds"], answer: 1, why: "A few seconds each keeps 30 seconds lively, as long as you don't cut too early." },
      ],
    },
    {
      id: "q5-gopuram", day: 7, name: "Tower Reveal", points: 10, boss: false, emoji: "🛕",
      brief: "Tilt slowly and smoothly up a tall tower or temple gateway.",
      lesson: {
        title: "Reveal it from the ground up",
        vibe: "Ground first, sky last. A slow reveal like this gives people goosebumps.",
        steps: [
          "In the Control Center, set the gimbal mode to Tilt Locked. Your hand now steers left and right only, and the up and down angle stays fixed.",
          "Change Rotational Speed to Slow.",
          "Start framed on the base of the tower and count two seconds without moving.",
          "Ease the joystick upward with light, constant pressure. The smaller the push, the slower the climb.",
          "Let the shot rest on the very top for 2 seconds, then end the recording.",
        ],
        tips: [
          "Film it a few times and keep the smoothest take.",
          "Visit early or late in the day, when low sun picks out every groove in the stone.",
          "Check the photography rules before you film, and be respectful.",
        ],
        videos: [chapter(1459, "The gimbal modes explained")],
      },
      quiz: [
        { q: "Which gimbal mode stops your hand from changing the tilt?", options: ["Tilt Locked", "Follow", "FPV"], answer: 0, why: "Tilt Locked lets your hand steer left and right only. The joystick alone moves the tilt, so it stays even." },
        { q: "How do you get a really slow tilt-up?", options: ["A gentle, even push up on the joystick", "A quick flick of your wrist", "Press Zoom while you tilt"], answer: 0, why: "How far you push sets the speed, so a small push means a slow climb." },
        { q: "Which setting calms the gimbal's movement down?", options: ["Rotational Speed: Slow", "Brightness: High", "Resolution: 4K"], answer: 0, why: "On Slow, the gimbal reacts more lazily, so small jolts from your hand don't show." },
      ],
    },
    {
      id: "q6-carving", day: 8, name: "Carving Closer", points: 10, boss: false, emoji: "🪷",
      brief: "Glide in slowly on a carving at 3x.",
      lesson: {
        title: "Push in slowly at 3x",
        vibe: "Move in close, slowly, as if the carving is whispering to you.",
        steps: [
          "Switch to 3x with one Zoom press. Leave some breathing room around the carving in the frame.",
          "Pick Tilt Locked to stop the frame rising and dipping as you walk.",
          "Do the ninja walk. Keep a slight bend in your knees and roll each foot from heel to toe in small steps.",
          "Glide for 5 to 8 seconds and finish resting on the detail.",
        ],
        tips: [
          "Moving closer beats zooming. The background slides past as you walk, which adds depth.",
          "Short on space? Press and hold the Zoom button for a smooth zoom in. It's a shortcut, and that's fine.",
        ],
        videos: [chapter(434, "The two lenses & how to zoom")],
      },
      quiz: [
        { q: "What counts as a real push-in?", options: ["Stepping slowly closer to it", "Holding down the Zoom button"], answer: 0, why: "Moving your body changes how the background lines up, and that reads as depth. Zooming is fine when you can't walk." },
        { q: "What keeps a walking shot from bouncing?", options: ["Bent knees and small rolling steps", "Walk fast and get it over with", "Hold the camera over your head"], answer: 0, why: "Bent knees work like springs, so each footstep shakes the shot less." },
        { q: "The camera has wandered off to the side. What brings it back to centre?", options: ["Press the joystick twice", "Switch it off and on", "Give it a gentle shake"], answer: 0, why: "Two joystick presses point the camera straight ahead again." },
      ],
    },
    {
      id: "q7-track", day: 9, name: "Walk & Talk", points: 10, boss: false, emoji: "🚶‍♀️",
      brief: "Walk with ActiveTrack on and keep the person in the frame.",
      lesson: {
        title: "Walk & Talk with ActiveTrack",
        vibe: "Leave the steering to the camera and enjoy the conversation.",
        steps: [
          "Keep the gimbal in Follow. Tracking has limits in FPV, so see DJI's manual if it won't start.",
          "On the screen, double-tap whoever you want to follow. A frame appears around them, and from then on the camera holds them in the middle.",
          "Happy with your framing already? One press of the joystick starts tracking without re-centring.",
          "Stroll and talk together. The person should stay in the shot for the entire clip.",
          "Finished? One joystick press or a tap on the screen lets the person go.",
        ],
        tips: [
          "Gesture Control can also start and stop tracking with an open palm. See DJI's manual to turn it on.",
          "In dim places tracking can lose its grip, so pick a bright route.",
        ],
        videos: [chapter(1359, "How to track a subject")],
      },
      quiz: [
        { q: "What starts ActiveTrack on a person?", options: ["Double-tap their image on the screen", "Say \"track\" out loud", "Press Zoom three times"], answer: 0, why: "The double-tap picks the subject, and the camera then holds them in the centre." },
        { q: "How do you end tracking?", options: ["A joystick press or a screen tap", "Cover the lens", "Wait 10 seconds"], answer: 0, why: "Either control works. One joystick press or one tap on the screen and tracking stops." },
        { q: "Where does ActiveTrack have the hardest time?", options: ["Bright daylight", "Very dark hallways", "Outdoors"], answer: 1, why: "The camera tracks by sight, and darkness makes the person hard to pick out." },
      ],
    },
    {
      id: "q8-temple-story", day: 10, name: "Temple Storyteller", points: 25, boss: true, emoji: "🏆",
      brief: "A 30-second vertical temple story with three or more shot types.", length: { min: 25, max: 35 },
      lesson: {
        title: "Boss: Temple Storyteller",
        vibe: "Pull every trick together into one 30-second story. This is the final boss!",
        steps: [
          "Film in Portrait and sketch a tiny story. You arrive, the place is revealed, you find a detail, then a human moment.",
          "Shot type 1 is the tower reveal you practised in Quest 5.",
          "Shot type 2 is the carving push-in at 3x from Quest 6.",
          "Shot type 3 is a person on the move, filmed walking or with ActiveTrack as in Quest 7.",
          "Want a voice in it? Say a line into the Mic Mini 2 at the start or the end.",
          "Trim the story to roughly 30 seconds, upload it, then claim your reward 🎁",
        ],
        tips: [
          "Open with your best shot so people stay to watch.",
          "For the ending, choose something peaceful, like a flickering lamp or a smile.",
        ],
        videos: [CINEMATIC],
      },
      quiz: [
        { q: "Which tiny story shape works?", options: ["Arrive, reveal, detail, then a human moment", "Detail, detail, detail", "One long take"], answer: 0, why: "With four beats, even 30 seconds feels like a complete story." },
        { q: "Where does your strongest shot belong?", options: ["First", "Tucked in the middle", "Saved for the final second"], answer: 0, why: "People decide fast whether to keep watching. Win them over in the opening seconds." },
        { q: "What's the minimum number of shot types for this boss?", options: ["1", "2", "3 or more"], answer: 2, why: "Count them up. The tower reveal, the carving push-in and the walking shot make three." },
      ],
    },
  ],

  milestones: [
    { id: "week1", emoji: "🌟", name: "Week 1 cleared", quests: ["q1-unbox", "q2-zoom", "q3-voice", "q4-first-clip"] },
    { id: "week2", emoji: "🪔", name: "Temple week cleared", quests: ["q5-gopuram", "q6-carving", "q7-track", "q8-temple-story"] },
  ],

  warmup: {
    title: "Warm-up",
    intro: "Get your kit ready before the first quest opens. Nothing to upload, just tick each step as you go.",
    doneText: "Ready to roll! 🎒 See you at Quest 1.",
    doneShort: "Kit charged, paired and tested.",
    steps: [
      { id: "w-unbox", label: "Unbox the Creator Combo", how: "Take every piece out of the box and set them side by side, camera and mic transmitter included. Filming the unboxing counts as practice!" },
      { id: "w-charge", label: "Charge the camera", how: "Plug it in with the USB-C cable from the box and let the battery fill up all the way before day one." },
      { id: "w-mimo", label: "Activate it in DJI Mimo", how: "Install DJI Mimo on your phone and let the app walk you through activating the camera. It's a one-time job." },
      { id: "w-power", label: "Power on and say hi", how: "Tap Shutter/Record once and the camera starts up. To shut it down, press and hold that button." },
      { id: "w-mic", label: "Pair the Mic Mini 2", how: "From the Control Center on the camera, choose Wireless Microphone and follow along. When a volume meter appears, you're paired." },
      { id: "w-test", label: "Record a 5-second test", how: "Film a few seconds of yourself waving, then download that clip through DJI Mimo. Now you know how clips reach your gallery." },
    ],
  },

  academy: {
    name: "Pocket 4P Academy",
    intro: "Everything you need to learn your 4P, in one place. About five minutes a lesson, one tiny challenge each, and a badge for every level you clear.",
    cheatSheet: {
      title: "The 4P in one minute",
      hint: "Buttons & basics, tap to open",
      items: [
        { label: "Power on", how: "One press of Shutter/Record turns it on. Hold the same button down to turn it off." },
        { label: "Record", how: "Tap Shutter/Record to start filming. Tap it again to stop." },
        { label: "3x lens", how: "One tap of Zoom gives 3x and the next gives 6x. Tap once more for 1x." },
        { label: "Recenter", how: "Two presses on the joystick point the camera straight ahead again." },
        { label: "Selfie flip", how: "Three presses on the joystick turn the camera around to face you." },
        { label: "Move the camera", how: "Push the joystick sideways to pan, or up and down to tilt. A bigger push moves it faster." },
        { label: "Tilt or zoom", how: "One press of the Custom button swaps the joystick's up and down between tilting and zooming." },
        { label: "Settings", how: "A downward swipe from the screen's top edge opens the Control Center. Gimbal mode and the mic live there." },
        { label: "Vertical", how: "For tall short videos, pick Portrait or Auto-Rotation as the orientation in settings." },
        { label: "Smoother moves", how: "With Rotational Speed on Slow, the gimbal trails your hand in a softer, calmer way." },
        { label: "To your phone", how: "Download a clip from the album in DJI Mimo to your gallery, then upload it here." },
      ],
    },
    levels: [
      {
        id: "starter", emoji: "🌱", name: "Starter", tagline: "Hold it, turn it on, hit record.",
        lessons: [
          {
            slug: "meet-your-4p", emoji: "👋", title: "Meet your 4P",
            why: "Almost everything happens on three controls. Once they feel familiar, the rest is easy.",
            steps: [
              "Shutter/Record button. One press turns the camera on, and also starts or stops a recording. Press and hold it to turn the camera off.",
              "Zoom button. The first press gives 3x, the second gives 6x, and the third takes you to 1x again.",
              "Joystick. Push it to aim the camera. Two presses recenter it, and three presses turn it to face you.",
              "Control Center. A swipe down from the top edge brings up gimbal mode, mic options and other settings.",
            ],
            tryIt: "Without peeking at this page, turn it on, point the camera at yourself, recenter it and turn it off.",
            quiz: [
              { q: "The camera is aimed somewhere strange. What's the quickest fix?", options: ["Press the joystick twice", "Turn it off and on", "Hold down Zoom"], answer: 0, why: "Press the joystick twice and the camera returns to facing forward." },
              { q: "Where do you find gimbal mode and the mic settings?", options: ["Swipe down for the Control Center", "Only in the DJI Mimo app", "Under a flap on the base"], answer: 0, why: "The Control Center opens with a swipe down from the top edge of the screen." },
            ],
            video: chapter(248, "How to use the 4P"),
          },
          {
            slug: "first-recording", emoji: "⏺️", title: "Your first recording",
            why: "Calm openings and endings make clips easy to cut. You'll be the one editing, so do yourself a favour.",
            steps: [
              "Pick Video mode before you start. Photo and Slow Motion are separate modes.",
              "After you start recording, count a slow one before you move.",
              "Keep your arms close to your sides and move gently. Small wobbles are the gimbal's job.",
              "Pause for a second, then press the button again to stop.",
            ],
            tryIt: "Pick one thing and film three takes of about 5 seconds. Stay put for the first, walk gently for the second and turn on the spot for the third.",
            quiz: [
              { q: "What's the point of a still second before and after you move?", options: ["It gives you clean places to cut", "It saves battery", "The camera requires it"], answer: 0, why: "Still moments at each end make clips simple to join." },
              { q: "How should you hold it while walking?", options: ["Arms close in, walking slowly", "Arm stretched up high", "Waving it around like a flashlight"], answer: 0, why: "Arms in and slow feet mean less bounce from your body." },
            ],
          },
          {
            slug: "clips-to-phone", emoji: "📲", title: "Clips to your phone",
            why: "Each quest upload begins in your phone's gallery. Practise the trip there until it's automatic.",
            steps: [
              "Turn the camera on, connect it, and open DJI Mimo.",
              "Head to the album and choose a clip.",
              "Tap download, and the clip saves to your phone's gallery.",
              "Choose it from your gallery on the upload button here. The app makes a small 360p copy on your phone before it sends it.",
            ],
            tryIt: "Save one of the clips you filmed in Your first recording, then spot it in your gallery.",
            quiz: [
              { q: "Which app do you use to copy clips off the 4P?", options: ["DJI Mimo", "Your gallery app", "A social app"], answer: 0, why: "The download button lives in the album inside DJI Mimo." },
              { q: "Do you have to shrink a clip before uploading it here?", options: ["No, the app shrinks it for you", "Yes, export a 360p copy yourself first"], answer: 0, why: "The app turns it into a 360p copy on your phone as part of the upload. A large 4K file is no problem." },
            ],
            video: chapter(1984, "How to transfer the files"),
          },
          {
            slug: "gimbal-modes", emoji: "🌀", title: "The three gimbal modes",
            why: "Each gimbal mode reacts to your hand in its own way. Pick the right one and half the job is done.",
            steps: [
              "Follow, the starting mode, turns the camera wherever your hand goes but never lets the horizon tip. Pick it for vlogs and walks.",
              "Tilt Locked keeps the up and down angle fixed and lets your hand steer only left and right. It's the mode for reveals and push-ins.",
              "FPV copies every move your hand makes, up and down too. Save it for lively, playful shots.",
              "The gimbal mode icon sits in the Control Center. Swipe down to reach it.",
            ],
            tryIt: "Walk the same short path three times, once per mode, and watch the takes side by side in DJI Mimo.",
            quiz: [
              { q: "Which mode suits a slow tilt from the base of a tower to its top?", options: ["Tilt Locked", "FPV", "Follow"], answer: 0, why: "The joystick becomes the only thing that changes the tilt, which keeps the climb smooth." },
              { q: "Which mode is on by default?", options: ["Follow", "FPV", "Tilt Locked"], answer: 0, why: "It's the mode the camera starts in, and it's the right pick for most everyday filming." },
            ],
            video: chapter(1459, "The gimbal modes explained"),
          },
        ],
      },
      {
        id: "explorer", emoji: "🧭", name: "Explorer", tagline: "Pick a lens, get clean sound, find good light.",
        lessons: [
          {
            slug: "two-lenses", emoji: "🔭", title: "Two real lenses",
            why: "Your 4P has a wide camera and a 3x medium telephoto camera. Each one tells a story its own way.",
            steps: [
              "Use 1x wide to show the whole location before anything else.",
              "3x brings faces and details forward and softens what's behind them. It's lovely for portraits.",
              "Past 3x, the camera zooms digitally. 6x is playful, but the picture gets softer.",
              "The Zoom button steps from 1x to 3x to 6x, then back to 1x.",
            ],
            tryIt: "Stand in one place and film a friend or a houseplant twice, wide and then at 3x. Which take feels more like a film?",
            quiz: [
              { q: "Which lens gives the most flattering portrait?", options: ["3x", "1x wide", "6x digital zoom"], answer: 0, why: "Faces look natural at 3x, and the background falls out of focus." },
              { q: "When should you stay on 1x?", options: ["Showing the whole place", "Filling the frame with an earring", "Hiding the background"], answer: 0, why: "The wide view tells viewers where they are before anything else happens." },
            ],
            video: chapter(434, "The two lenses & how to zoom"),
          },
          {
            slug: "vertical-video", emoji: "📱", title: "Vertical video",
            why: "Short-video apps use a tall 9:16 frame. Film vertical and you won't have to crop awkwardly later.",
            steps: [
              "In settings, pick Portrait or Auto-Rotation as the orientation.",
              "Put a person's eyes roughly one third from the top, with a little space above their head.",
              "Keep the important stuff near the centre, because social apps put buttons and captions along the edges.",
            ],
            tryIt: "Film a 10-second vertical hello to the camera, then watch it back in DJI Mimo.",
            quiz: [
              { q: "What shape do vertical video apps use?", options: ["9:16 vertical", "16:9 horizontal", "Square"], answer: 0, why: "A tall frame fills the whole phone screen." },
              { q: "In a tall frame, where is the safest spot for the important stuff?", options: ["Near the middle", "Along the bottom edge", "In a corner"], answer: 0, why: "The app's buttons and text sit along the sides and bottom, hiding anything there." },
            ],
          },
          {
            slug: "great-sound", emoji: "🎙️", title: "Clean sound with the Mic Mini 2",
            why: "People put up with soft video, but bad sound makes them leave. The mic fixes that.",
            steps: [
              "Pair it once. Swipe down, choose Wireless Microphone and do what the screen says. After that it reconnects on its own.",
              "Clip it on roughly a hand's width under your chin.",
              "On a breezy day, fit the furry wind cover if your kit has one and keep the wind behind you.",
              "Check the audio with headphones in DJI Mimo while you're still on location.",
            ],
            tryIt: "Say the same sentence twice, once with the Mic Mini 2 and once without it. Which one sounds closer?",
            quiz: [
              { q: "Once you've paired the mic, what happens next time?", options: ["It reconnects by itself", "You pair it again every time"], answer: 0, why: "Pairing is a one-time job. After that, the two find each other on their own." },
              { q: "It's windy outside. What should you do?", options: ["Fit the wind cover and turn away from the wind", "Lift the mic above your head", "Ignore it and hope"], answer: 0, why: "Wind hitting the mic makes a deep roar. Cover the mic and shield it with your body." },
            ],
            video: chapter(1765, "How to connect and use a DJI Mic"),
          },
          {
            slug: "light", emoji: "☀️", title: "Find the light",
            why: "Before you touch a setting, move towards better light. Nothing changes a clip's look more.",
            steps: [
              "Turn so the window or the sun is in front of you.",
              "The soft light soon after sunrise and shortly before sunset, called golden hour, brings out texture in stone.",
              "Strong noon sun throws dark shadows under eyes. Move into open shade.",
              "In a dim room or at night, light up faces with the fill light accessory, if your kit includes it.",
            ],
            tryIt: "Film a quick selfie looking towards a window, then turn around and film another. Compare your face in both.",
            quiz: [
              { q: "The window looks bright but your face looks dark. What went wrong?", options: ["The window is behind you", "The lens is dirty", "The mic is off"], answer: 0, why: "The camera exposes for the bright window, so your face drops into shadow. Swap places with the light." },
              { q: "When does temple stone look most golden?", options: ["Soon after sunrise or late in the afternoon", "Midday", "Midnight"], answer: 0, why: "When the sun sits low, its warm light skims across the stone and shows off its texture." },
            ],
            video: chapter(1834, "How to use the fill light"),
          },
        ],
      },
      {
        id: "creator", emoji: "🎬", name: "Creator", tagline: "Smooth moves, tracking and storytelling.",
        lessons: [
          {
            slug: "smooth-moves", emoji: "🪶", title: "Smooth, cinematic moves",
            why: "Big-budget footage rarely rushes. Moving slowly and on purpose gets you that look.",
            steps: [
              "Change Rotational Speed to Slow so the gimbal follows more gently.",
              "Let the joystick do your pans and tilts. Barely pushing it makes the slowest moves.",
              "When you walk, use the ninja walk with soft knees and heel-to-toe steps.",
              "Pause for a beat before every move and after it.",
            ],
            tryIt: "Use the joystick to sweep from one wall of a room to the other in 6 seconds. Aim for zero wobble.",
            quiz: [
              { q: "Which pan looks most like a film?", options: ["Slow and steady", "Fast and jumpy", "Plenty of zooming"], answer: 0, why: "Unhurried movement makes the viewer feel you planned the shot." },
              { q: "How do you keep walking shots from bouncing?", options: ["Bend your knees and roll heel to toe", "Quick tiptoe steps", "Stretch your arm out in front"], answer: 0, why: "Bent knees absorb the jolt of each footstep before it reaches the camera." },
            ],
            video: chapter(1548, "Intelligent gimbal features"),
          },
          {
            slug: "tracking", emoji: "🎯", title: "ActiveTrack",
            why: "The camera can follow a person for you, so you can enjoy the moment.",
            steps: [
              "Double-tap a person on the screen. From then on, the camera works to keep them in the centre.",
              "A single joystick press also starts tracking, but holds the framing you already chose.",
              "To end tracking, give the joystick a press or tap the screen.",
              "Tracking works best in good light and struggles in very dark places.",
            ],
            tryIt: "Get a friend to stroll by and keep them tracked for about 10 seconds.",
            quiz: [
              { q: "Which move starts ActiveTrack and centres the person?", options: ["Double-tap their image on the screen", "Press Zoom twice", "Shake the camera"], answer: 0, why: "A double-tap starts tracking and keeps them in the middle." },
              { q: "You like your framing. How do you start tracking without changing it?", options: ["Press the joystick once", "Press Shutter twice", "Swipe up"], answer: 0, why: "A single joystick press starts tracking without reframing the shot." },
            ],
            video: chapter(1359, "How to track a subject"),
          },
          {
            slug: "shot-types", emoji: "🧩", title: "Shot types make a story",
            why: "A story needs variety. Switching between wide, medium and close shots gives you that.",
            steps: [
              "A wide shows where we are. Use 1x and get the whole place in.",
              "A medium shows who is here, usually a person cut off around the waist.",
              "A close-up shows what matters. Use 3x on hands, eyes or a carving.",
              "Practise the five-shot recipe: a close-up of hands, a close-up of a face, a wide, a shot over someone's shoulder, and an unusual angle.",
            ],
            tryIt: "Pick a small everyday task, like watering a plant, and film it as five short shots using the recipe.",
            quiz: [
              { q: "Which shot shows the viewer the location?", options: ["Wide", "Close-up", "Detail"], answer: 0, why: "A wide shot sets the scene." },
              { q: "Why mix different shot types?", options: ["Variety holds attention and builds a story", "It saves storage", "Social apps require it"], answer: 0, why: "Changing the shot size gives the edit a rhythm and tells viewers what matters." },
            ],
          },
          {
            slug: "slow-mo-and-lapses", emoji: "🐢", title: "Slow motion & timelapses",
            why: "Slowing time down makes tiny moments feel big. Speeding it up shows a whole afternoon in seconds.",
            steps: [
              "On the wide camera, Slow Motion mode goes up to 8x slower, at 4K and 240fps. The 3x camera has its own top speed, so see DJI's manual.",
              "Good slow-motion subjects are splashing water, blowing hair, a flickering flame or birds lifting off.",
              "There are three timelapse modes. Hyperlapse is for when you move, Timelapse keeps the camera still, and Motionlapse pans slowly.",
              "For a timelapse, set the camera down somewhere solid so it doesn't move at all.",
            ],
            tryIt: "Grab a short slow-motion moment, like a splash or a flame, then make a 10-second timelapse of moving clouds.",
            quiz: [
              { q: "What's the most slow motion you get on the wide camera?", options: ["8x at 4K/240fps", "2x at 1080p", "No slow motion"], answer: 0, why: "At 4K and 240fps, the wide camera can slow action down as much as 8 times." },
              { q: "You walk, the camera moves with you, and it plays back sped up. Which mode is that?", options: ["Hyperlapse", "Timelapse", "Slow Motion"], answer: 0, why: "Hyperlapse is the timelapse mode made for walking." },
            ],
          },
        ],
      },
      {
        id: "pro", emoji: "🏆", name: "Pro", tagline: "Frame rates, colour and a pro-level edit.",
        lessons: [
          {
            slug: "frame-rates", emoji: "🎞️", title: "Resolution & frame rates",
            why: "Frame rate changes the mood. 24, 25 and 30 look natural and filmic, while 60 leaves room for slow motion in the edit.",
            steps: [
              "Record in 4K. You keep more detail, even when the final video plays on a small phone screen.",
              "For a film look, use 24 or 25fps. Everyday clips are fine at 30fps. Choose 60fps when the edit might need 2x slow motion.",
              "In Pro mode you control the shutter. For natural blur, aim for roughly twice the frame rate, so 1/50 at 25fps.",
              "Strong sunlight can push you to a faster shutter. An ND filter cuts the light so you can stay near that setting without a washed-out image.",
            ],
            tryIt: "Record a short walk twice, at 25fps and 60fps. In your editor, slow the 60fps take to 50% and compare.",
            quiz: [
              { q: "Which frame rate leaves room for clean half-speed slow motion in the edit?", options: ["60fps", "24fps", "1fps"], answer: 0, why: "Half of 60 is 30 frames each second, which still looks smooth." },
              { q: "At 25fps, what shutter speed gives natural motion blur?", options: ["About 1/50", "1/2000", "1 second"], answer: 0, why: "1/50 is about twice 25, and that ratio gives blur that looks natural." },
            ],
            video: chapter(664, "The best settings for video"),
          },
          {
            slug: "colour", emoji: "🎨", title: "Colour profiles: Normal and D-Log",
            why: "Log footage looks dull at first, but it holds on to detail in bright skies and deep shade. You fix the colour later in the edit.",
            steps: [
              "Normal looks good straight out of the camera. Stick with it while you learn and for quick posts.",
              "D-Log and D-Log 2 look flat, and that flat footage keeps the most detail in highlights and shadows.",
              "D-Log 2 only works on the 1x wide camera. See DJI's manual for its other limits.",
              "To bring flat Log footage back to normal colour, add a LUT in your editor. A LUT is a colour preset.",
            ],
            tryIt: "Pick a bright outdoor view and record it twice, in Normal and in D-Log. Grade the Log take with a Rec.709 LUT in your editor, then compare.",
            quiz: [
              { q: "You're new to editing. Which colour profile should you use?", options: ["Normal", "D-Log 2", "It doesn't matter"], answer: 0, why: "Normal footage is ready to share the moment you stop recording." },
              { q: "Which camera can use D-Log 2?", options: ["Only the 1x wide camera", "Both cameras", "Only the 3x camera"], answer: 0, why: "Only the wide 1x camera offers D-Log 2." },
            ],
            video: chapter(1063, "Colour profiles & D-Log 2"),
          },
          {
            slug: "edit-and-post", emoji: "✂️", title: "Edit and share like a pro",
            why: "A good edit is what keeps people watching until the last second.",
            steps: [
              "Win people over within 2 seconds. Open on your boldest shot.",
              "Cut on movement. Make each cut in the middle of an action and viewers barely notice it.",
              "Hold each clip for about 2 to 4 seconds, and time your cuts to the music.",
              "Put captions on. Plenty of viewers keep their sound muted.",
              "Leave people with a quiet or unexpected final shot. Then share it at a time your viewers tend to be around.",
            ],
            tryIt: "Choose five favourite shots and build a 15-second vertical video. Give it music, captions and a bold first shot.",
            quiz: [
              { q: "Which spot in the edit gets your best shot?", options: ["The very start", "Somewhere in the middle", "The last second"], answer: 0, why: "A strong opening stops people scrolling away." },
              { q: "Why add captions?", options: ["Plenty of people watch with sound off", "Social apps require them", "They sharpen the picture"], answer: 0, why: "Without captions, anyone watching on mute misses the words." },
            ],
          },
        ],
      },
    ],
    moreVideos: [BEGINNER, AIR, TUTORIAL],
    officialVideos: { href: "https://www.dji.com/osmo-pocket-4p/video", text: "DJI's official Pocket 4P videos" },
  },
} satisfies ContentPack;
