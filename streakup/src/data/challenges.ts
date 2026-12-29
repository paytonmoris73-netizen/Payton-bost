import type { CategoryId, Challenge, Difficulty } from '@/domain/types';

// The starter library: safe, everyday activities only. No dares, diet or weight goals.
type Row = [id: string, title: string, difficulty: Difficulty, description: string, quick: [string, number], standard: [string, number], stretch: [string, number], featured?: 1];

const ROWS: Record<CategoryId, Row[]> = {
  learn: [
    ['le-word', 'New Word, Real Use', 'easy', 'Learn a word and put it to work.', ['Look up one unfamiliar word and say its meaning aloud.', 3], ['Learn a word and write three sentences that use it.', 8], ['Learn three related words and use them in a short paragraph.', 18], 1],
    ['le-map', 'Somewhere New', 'easy', 'Get to know a place on the map.', ['Find a country you know little about and name its capital.', 4], ['Read about that place and note three things that surprised you.', 10], ['Sketch a simple map of its region and label what you learned.', 20]],
    ['le-how', 'How It Works', 'moderate', 'Understand one everyday object.', ['Pick an object nearby and guess how it works.', 3], ['Read or watch an explanation and write it in your own words.', 12], ['Draw a labelled diagram and explain it to someone.', 22]],
    ['le-phrase', 'Say Hello Differently', 'easy', 'Practise a greeting in another language.', ['Learn how to say hello and thank you.', 5], ['Learn five useful phrases and practise them aloud.', 10], ['Write and rehearse a short introduction about yourself.', 20], 1],
    ['le-history', 'On This Day', 'easy', 'Discover one moment from history.', ['Read about one event that happened on today\'s date.', 4], ['Summarise the event in three sentences.', 9], ['Find two sources and note where they agree and differ.', 18]],
  ],
  create: [
    ['cr-sketch', 'Five-Line Sketch', 'easy', 'Draw what\'s in front of you, simply.', ['Sketch one object using no more than five lines.', 3], ['Draw the object with shading from one light source.', 10], ['Draw a small scene with three objects and a background.', 22], 1],
    ['cr-story', 'Tiny Story', 'moderate', 'Write something that didn\'t exist this morning.', ['Write a two-sentence story.', 5], ['Write a 100-word story with a beginning, middle and end.', 12], ['Write a one-page story told from an object\'s point of view.', 25], 1],
    ['cr-photo', 'Light Hunt', 'easy', 'Look for interesting light and capture it.', ['Take one photo of a shadow you like.', 4], ['Take five photos of the same object in different light.', 10], ['Make a themed set of six photos and give it a title.', 20]],
    ['cr-collage', 'Colour Study', 'easy', 'Collect colours that belong together.', ['Name three colours you can see that work well together.', 3], ['Arrange five small objects by colour and photograph them.', 9], ['Design a five-colour palette and use it in a small drawing.', 20]],
    ['cr-sound', 'Melody Minute', 'moderate', 'Make a little music of your own.', ['Hum a new tune for twenty seconds.', 3], ['Tap out a rhythm and add a hummed melody over it.', 8], ['Record a one-minute piece and give it a name.', 18]],
  ],
  focus: [
    ['fo-single', 'One-Task Block', 'moderate', 'Give one task your full attention.', ['Spend five minutes on one task with notifications off.', 5], ['Work on one task for twelve minutes without switching.', 12], ['Complete two ten-minute focus blocks with a short pause between.', 22], 1],
    ['fo-read', 'Quiet Pages', 'easy', 'Read without reaching for your phone.', ['Read two pages of anything.', 4], ['Read for ten minutes with your phone in another room.', 10], ['Read for twenty minutes, then write one thing you remember.', 22], 1],
    ['fo-breathe', 'Settle In', 'easy', 'Take a calm pause before what\'s next.', ['Sit quietly and notice five normal breaths.', 2], ['Sit for six minutes and notice sounds around you.', 6], ['Take twelve quiet minutes with no screens.', 12]],
    ['fo-plan', 'Top Three', 'easy', 'Decide what matters today.', ['Write down the one thing you most want to finish.', 3], ['List three priorities and do the first step of one.', 10], ['Plan your day in blocks and complete the first block.', 25]],
    ['fo-notice', 'Detail Spotting', 'easy', 'Sharpen your attention.', ['Notice three details in your room you usually miss.', 3], ['Look out of a window for five minutes and list what changes.', 7], ['Describe a familiar object in ten precise sentences.', 15]],
  ],
  organization: [
    ['or-desk', 'Clear Surface', 'easy', 'Reset one small space.', ['Remove five things that don\'t belong on a surface.', 4], ['Clear and wipe your desk or table.', 10], ['Sort one drawer into keep, move and recycle.', 20], 1],
    ['or-inbox', 'Inbox Sweep', 'easy', 'Tame a little digital clutter.', ['Delete or archive ten old emails or messages.', 4], ['Unsubscribe from three lists you no longer read.', 9], ['Set up folders and file a batch of messages.', 18]],
    ['or-photos', 'Photo Tidy', 'easy', 'Make your camera roll lighter.', ['Delete ten duplicate or blurry photos.', 4], ['Make one album and add your favourites.', 10], ['Review a whole month of photos and back up the keepers.', 22]],
    ['or-bag', 'Bag Reset', 'easy', 'Start tomorrow with a tidy bag.', ['Remove rubbish from your bag or pockets.', 3], ['Empty your bag, sort it, and repack what you need.', 8], ['Pack everything for tomorrow and write a short checklist.', 15]],
    ['or-week', 'Week Ahead', 'moderate', 'Look forward so nothing sneaks up.', ['Check tomorrow and note one thing to prepare.', 4], ['Write down this week\'s key dates.', 10], ['Plan the week, including one rest slot and one treat.', 20], 1],
  ],
  movement: [
    ['mo-stretch', 'Desk Unwind', 'easy', 'Ease out of sitting still.', ['Roll your shoulders and stretch your arms gently.', 2], ['Do a comfortable head-to-toe stretch.', 8], ['Follow a gentle stretching routine you enjoy.', 18], 1],
    ['mo-walk', 'Fresh Air Loop', 'easy', 'Step away and look around, at your own pace.', ['Stand up and walk around your home or office.', 3], ['Take a relaxed ten-minute walk somewhere familiar and safe.', 10], ['Take a twenty-minute stroll and notice three new things.', 20], 1],
    ['mo-dance', 'One Good Song', 'easy', 'Move however feels good.', ['Sway or tap along to half a song.', 2], ['Dance freely to one whole song.', 4], ['Make a three-song playlist and move to all of it.', 12]],
    ['mo-balance', 'Steady Stand', 'easy', 'Practise balance near a wall or chair for support.', ['Stand tall and notice your posture for one minute.', 1], ['Try balancing on each foot while holding support.', 5], ['Learn a simple beginner balance sequence with support nearby.', 12]],
    ['mo-garden', 'Active Chore', 'easy', 'Let a useful task get you moving.', ['Water a plant or carry a few things back to their place.', 3], ['Tidy one room while staying on your feet.', 10], ['Spend twenty minutes gardening or doing a light chore.', 20]],
  ],
  kindness: [
    ['ki-thanks', 'Say Thanks', 'easy', 'Let someone know you noticed.', ['Thank someone for something specific.', 2], ['Write a short thank-you note to someone you know.', 8], ['Write a thoughtful letter and deliver it.', 20], 1],
    ['ki-compliment', 'Kind Words', 'easy', 'Offer a genuine compliment.', ['Compliment a friend or family member\'s effort.', 2], ['Send an encouraging message to someone you know well.', 5], ['Make a small card for someone who could use a lift.', 15]],
    ['ki-help', 'Lend a Hand', 'moderate', 'Make someone\'s day a bit easier.', ['Do one tiny helpful thing at home.', 5], ['Offer to take on a chore for someone you live with.', 12], ['Plan and complete a helpful surprise for your household.', 25]],
    ['ki-self', 'Be Your Own Friend', 'easy', 'Speak to yourself kindly.', ['Name one thing you did well today.', 2], ['Write three things you appreciate about yourself.', 6], ['Write yourself a letter to open next month.', 15]],
    ['ki-share', 'Pass It On', 'easy', 'Share something useful or good.', ['Recommend a song or book to a friend.', 3], ['Share a helpful tip with someone who\'d use it.', 8], ['Set aside unused items in good condition to donate with a trusted adult or charity.', 20]],
  ],
  everyday: [
    ['ev-water', 'Green Care', 'easy', 'Look after something that grows.', ['Check whether a plant needs water.', 2], ['Water and tidy your plants.', 8], ['Learn the light and water needs of one plant and label it.', 15]],
    ['ev-recipe', 'Kitchen Skill', 'moderate', 'Get more comfortable in the kitchen.', ['Read a simple recipe and note what you\'d need.', 5], ['Make a simple snack, asking for help with anything hot or sharp.', 12], ['Help cook a full dish and write down the steps.', 25], 1],
    ['ev-budget', 'Money Check', 'easy', 'Get a clearer picture of spending.', ['Write down the last thing you bought and why.', 3], ['List this week\'s spending in three groups.', 10], ['Set one savings goal and plan how to reach it.', 18]],
    ['ev-fix', 'Tiny Fix', 'moderate', 'Sort something that\'s been waiting.', ['Name one small thing that needs attention.', 2], ['Fix or replace one safe, simple thing such as a loose label or flat battery in a remote.', 10], ['Clear two small jobs from your to-do list.', 22]],
    ['ev-wind', 'Evening Wind-Down', 'easy', 'Make tomorrow\'s start easier.', ['Put your phone to charge away from the bed.', 2], ['Set out what you need for the morning.', 8], ['Spend twenty screen-free minutes before bed.', 20], 1],
  ],
};

export const LIBRARY: Challenge[] = (Object.keys(ROWS) as CategoryId[]).flatMap((category) =>
  ROWS[category].map(([id, title, difficulty, description, quick, standard, stretch, featured]) => ({
    id,
    title,
    difficulty,
    description,
    category,
    frequency: 'daily' as const,
    minutes: standard[1],
    featured: featured === 1,
    levels: {
      quick: { mission: quick[0], minutes: quick[1] },
      standard: { mission: standard[0], minutes: standard[1] },
      stretch: { mission: stretch[0], minutes: stretch[1] },
    },
  })),
);
