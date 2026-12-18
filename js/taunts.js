/* QuestFit — the enemy's voice: personality-based taunts that react to what you do. */
'use strict';

const Taunts = (() => {
  /* Which personality each enemy tier has (index = ENEMIES tier). */
  /* tier → personality: Excuse Goblin, Sugar Imp, Snooze Knight, Static Ninja, Couch Golem, Doomscroll Demon,
     Burnout Wraith, Overthink Owl, Fast Food Ogre, Deadline Reaper, Sloth Dragon */
  const PERSONALITY = ['excuses', 'sugar', 'snooze', 'sneaky', 'brute', 'phone', 'spooky', 'worry', 'brute', 'dramatic', 'arrogant'];

  const LINES = {
    excuses: {
      morning: ["It's too early. Start tomorrow. Trust me.", 'You slept badly, so today doesn\'t count. That\'s the rule.'],
      day: ["You're busy. Workouts are for people with time.", "It's too hot, too cold, too Tuesday. Skip it."],
      evening: ["You've had a long day. You deserve the couch.", "It's late now. Monday is a better day to start."],
      late: ['Midnight soon. Might as well give up. Excuse accepted!', 'Too tired. Too late. Too bad. Hehe.'],
      hit: ['Hey! I had a perfectly good excuse!', 'Ow! That wasn\'t on my list!', 'Unfair! I wasn\'t ready!'],
      crit: ['MY SCROLL! You ripped my excuses!', 'That hurt more than "I forgot"!'],
      combo: ['Stop! I need time to think of a new excuse!', 'Too fast! My list is running out!'],
      idle: ["See? You don't need to do it now.", 'Just five more minutes… of nothing. Hehe.', 'I knew you\'d find a reason to stop.'],
      nervous: ['Wait… I\'m out of excuses?!', 'Okay, fine, maybe you CAN do it today.'],
      cocky: ['You look tired. That\'s a great excuse to lose.', 'One more loss and your gear is mine. No excuses.'],
      beaten: ['*drops scroll* …no excuse for that.', 'You won. I\'ll think of a reason why tomorrow.'],
      sleeping: ['Zzz… resting is a good excuse… zzz…', '*mumbles excuses in its sleep*'],
    },
    sugar: {
      morning: ['Breakfast? Have a donut! Or three!', 'Good morning, sweetie! Sugar rush time!'],
      day: ['A little snack won\'t hurt… or a big one!', 'Candy break! Every hour! Hehe!'],
      evening: ['Dessert first, workout never!', 'You earned a treat. You always earn a treat!'],
      late: ['Midnight snack o\'clock! Yum yum!', 'Just one more cookie before bed?'],
      hit: ['Ow! My lollipop!', 'Hey! Sticky fingers off!', 'That\'s not very sweet of you!'],
      crit: ['AAH! You cracked my candy staff!', 'SUGAR CRASH! Ow ow ow!'],
      combo: ['Too fast! I\'m getting dizzy! Wheee!', 'Stop! I\'m crashing!'],
      idle: ['Snack time? Snack time!', 'Psst… there\'s chocolate in the kitchen…', 'Sit down and eat something sweet!'],
      nervous: ['I feel… less sweet. Is that bad?', 'Okay okay, maybe one apple. ONE.'],
      cocky: ['You look hungry. And slow. Hehe!', 'One more loss and I\'ll trade your gear for candy!'],
      beaten: ['*melts like ice cream* …sticky…', 'Sugar crash… you win…'],
      sleeping: ['Zzz… gumdrops… zzz…', '*snores sweetly*'],
    },
    snooze: {
      morning: ['*BRRRING* …snooze. Snooze again. Snooze forever.', 'Five more minutes. Then five more. Then five more.'],
      day: ['A nap is basically a workout for your eyes.', 'Lie down. Just for a second. I promise.'],
      evening: ['Bedtime is near. Why bother now?', 'Too sleepy for push-ups… yaaawn.'],
      late: ['Tick tock… tick tock… midnight is coming…', 'It\'s late. Sleep, and let me win.'],
      hit: ['*BRRING* Hey, I was snoozing!', 'Ow! That rang my bell!', 'Rude wake-up call!'],
      crit: ['MY GEARS! You knocked my hands off!', 'ALARM! ALARM! That really hurt!'],
      combo: ['Stop! You\'re too awake!', 'Slow down, it\'s nap time!'],
      idle: ['Zzz… oh, you stopped too? Nice.', 'Tick… tock… tick… you\'re wasting time.', 'Lie down, my friend. Lie down…'],
      nervous: ['I\'m… running out of battery…', 'Maybe being awake isn\'t so bad…'],
      cocky: ['You look tired. Hit snooze. Lose. Easy.', 'One more loss and I\'ll set your alarm for 4 AM.'],
      beaten: ['*BRRRRING*… *clunk*. Battery dead.', 'You actually woke up. Impressive.'],
      sleeping: ['Zzz… snooze… snooze… zzz…', '*soft ticking*'],
    },
    phone: {
      morning: ['First thing in the morning? Check your phone. Obviously.', 'You have 47 notifications! Scroll, scroll, scroll!'],
      day: ['Just one more video. Then another. Then another.', 'Your feed misses you. Come back!'],
      evening: ['Evening = scrolling time. That\'s the law.', 'Why work out when you can watch others work out?'],
      late: ['Midnight scroll session? Don\'t mind if I do!', 'Look how late it is. Perfect for one more reel.'],
      hit: ['Hey! You cracked my screen!', 'Ow! That\'s not a like!', 'Low battery! Low battery!'],
      crit: ['MY PHONE! You smashed it!', 'NO SIGNAL! What did you DO?!'],
      combo: ['Too fast! I can\'t refresh that quickly!', 'Stop! My feed can\'t keep up!'],
      idle: ['Still scrolling? Good. Very good.', 'Ding! New notification! Ignore your quests!', 'Just check one app. Then another. Hehe.'],
      nervous: ['3% battery… this is bad…', 'Okay, maybe put me down for a bit…'],
      cocky: ['Your screen time is up. Your HP is down.', 'One more loss and I\'ll post your gear for sale.'],
      beaten: ['*screen goes black* …no signal…', 'Logged out… for today.'],
      sleeping: ['Zzz… airplane mode… zzz…', '*glows quietly on the nightstand*'],
    },
    worry: {
      morning: ['What if today goes wrong? Better not even start.', 'Hoo… have you thought about everything that could go wrong?'],
      day: ['Are you SURE that exercise is right? Better research it first.', 'What if you do it wrong? Hoo hoo.'],
      evening: ['Think about tomorrow. And next week. And next year. Hoo!', 'Overthinking is basically cardio for the brain.'],
      late: ['Lie awake and worry with me! Hoo!', 'Midnight is the best time to overthink.'],
      hit: ['Hoo! I didn\'t predict that!', 'Ow! My thoughts are scattered!', 'That wasn\'t in my 400 scenarios!'],
      crit: ['HOO! My whole plan collapsed!', 'My feathers! My spells! My thoughts!'],
      combo: ['Stop! I need time to think about this!', 'Too fast! I can\'t overthink that quickly!'],
      idle: ['Thinking about doing it is almost the same, right? Hoo.', 'Plan it a little more… and a little more…', 'Don\'t start until it\'s perfect. Hoo.'],
      nervous: ['Hoo… maybe action beats thinking…', 'I didn\'t think this through!'],
      cocky: ['What if you get knocked out? Think about it. Hoo.', 'One more loss and I\'ll worry your gear away.'],
      beaten: ['*feathers everywhere* …I should have seen that coming.', 'You stopped thinking and started doing. Hoo…'],
      sleeping: ['Zzz… hoo… what if… zzz…', '*thinks even while sleeping*'],
    },
    silly: {
      morning: ["Goood morning! I ate your breakfast. Blub.", "Rise and shine! Or don't. I'm a slime, I can wait."],
      day: ["Bloop! I'm still here. Are you?", "I've been jiggling all day. That counts as cardio, right?"],
      evening: ["Evening! Time for snacks, not squats. Blub!", "The sun's going down and so is your motivation. Hehe."],
      late: ["It's late! Go to bed and let me win. Blub.", "Sleepy? Me too. Let's both quit. Deal?"],
      hit: ["Ow! That squished me!", "Hey! I just got my goo the way I like it!", "Splat! Rude!"],
      crit: ["MY GOO! You split me in half!", "WAAAH! That was a big one!"],
      combo: ["Stop stop stop, I'm getting dizzy!", "Too fast! I'm wobbling!"],
      idle: ["Blub… blub… are you still there?", "I'm getting bored. Poke me with a push-up!", "Hellooo? Your quests are waiting. Blub."],
      nervous: ["I'm… I'm melting a little. Is that normal?", "Okay, maybe we can be friends?"],
      cocky: ["You look tired. Like, slime-tired.", "One more loss and I'll eat your gear. Nom."],
      beaten: ["*melts into a puddle* …blub.", "You win… I'm gonna go be a puddle now."],
      sleeping: ["Zzz… blub… zzz…", "*gentle jiggling snores*"],
    },
    sneaky: {
      morning: ["Psst. Skip the workout. Nobody's watching.", "Up already? I was going to hide your shoes."],
      day: ["I've been hiding behind your to-do list all day.", "You won't even notice when I take your streak."],
      evening: ["Getting dark… perfect time for me to strike.", "Shhh. Just lie on the couch. It's comfy."],
      late: ["Midnight's close. I can almost taste your HP.", "Tick tock. I'm sharpening my kunai."],
      hit: ["Hey! I didn't see that coming!", "Ugh, cheap shot!", "Grrr. Lucky."],
      crit: ["Where did THAT come from?!", "Ow ow ow! My cover is blown!"],
      combo: ["Wait, wait, I need to hide!", "You're too quick! No fair!"],
      idle: ["Still scrolling? I'm getting stronger…", "Your push-ups are waiting. I'm waiting too. Hehe.", "I'll just borrow your motivation while you're not using it."],
      nervous: ["Maybe I'll just… sneak away now…", "Let's call it a draw? No? Okay…"],
      cocky: ["Your gear looks shiny. It'll look better on me.", "One more loss and I'm taking something nice."],
      beaten: ["You got me… this time.", "I'll be back. Sneakier."],
      sleeping: ["Zzz… *one eye open* …zzz…", "Zzz… not sleeping… just… resting…"],
    },
    sarcastic: {
      morning: ["Oh look, you're awake. Wow. Inspiring.", "Morning. I'd say 'good', but I've seen your plans."],
      day: ["Still at zero? Bold strategy.", "Fascinating. Another day of 'I'll do it later'."],
      evening: ["Evening already? Time flies when you do nothing.", "Let me guess: you'll start tomorrow."],
      late: ["A few hours left. Totally enough time. Sure.", "Great plan, doing everything at the last minute."],
      hit: ["Ow. Congratulations, I guess.", "Wow, a whole exercise. Proud of you.", "Rattle. That tickled."],
      crit: ["Okay. THAT one actually hurt.", "I felt that in my bones. And I'm ALL bones."],
      combo: ["Slow down, you'll pull something.", "Who even are you right now?"],
      idle: ["Don't mind me, just watching you not work out.", "Your quests aren't going to complete themselves. Shocking, I know.", "Riveting. Truly."],
      nervous: ["Fine. You're… competent. Ugh.", "Okay, I may have underestimated you."],
      cocky: ["Your HP is looking a bit… thin.", "I'd hate to see you lose your gear. Kidding, I'd love it."],
      beaten: ["*falls apart* Typical.", "Well. That was embarrassing for me."],
      sleeping: ["Zzz… wake me when you do something… zzz…", "*sarcastic snoring*"],
    },
    brute: {
      morning: ["ME AWAKE. YOU WEAK.", "Morning! Me eat rocks for breakfast. You eat cereal. Ha."],
      day: ["YOU NO TRAIN? ME SMASH.", "Me lift boulders all day. You lift phone."],
      evening: ["Night coming. Me hit hard tonight.", "You tired? Me not tired. Me NEVER tired."],
      late: ["Soon midnight. Then SMASH TIME.", "Me count down. Me bad at counting. But SOON."],
      hit: ["OOF! You hit good!", "Grr! Me barely felt that!", "HNNG. Me angry now."],
      crit: ["OWWW! MY FACE!", "BIG HIT! Me respect. Also ow."],
      combo: ["TOO MANY HITS! ME CONFUSED!", "STOP! Me need break!"],
      idle: ["WHY YOU STOP? Me want fight!", "Hello?! Do squats! Me watching!", "You sit. Me grow stronger. Simple math."],
      nervous: ["Me… maybe go home soon.", "Okay okay! You strong! Me admit!"],
      cocky: ["You look squishy today. Me like.", "One more loss and me take your shiny things."],
      beaten: ["*thud* Me… nap now.", "You strong. Me go eat rocks and cry."],
      sleeping: ["ZZZ… SNORK… ZZZ…", "*snores so loud the ground shakes*"],
    },
    spooky: {
      morning: ["The morning light can't save you…", "I haunted your alarm. That's why you snoozed."],
      day: ["Your quests whisper to me… they're lonely…", "I feel your motivation fading… delicious…"],
      evening: ["The cold creeps closer as the sun sets…", "Brrr… can you feel my chill? That's your streak freezing."],
      late: ["The midnight hour approaches… and so do I…", "Soon… soon your HP will be mine…"],
      hit: ["You… touched me?! How?!", "Ooooh… that stung…", "The chill… it's breaking…"],
      crit: ["AAAAH! The warmth! It burns!", "Impossible! You struck my spirit!"],
      combo: ["Too much light! Too much energy!", "Stop moving so fast… I can't haunt you properly…"],
      idle: ["So quiet… so still… just how I like it…", "Your quests are getting cold… like me…", "Wooooo… do something…"],
      nervous: ["I'm… fading… this isn't fair…", "Perhaps… I'll haunt someone lazier…"],
      cocky: ["Your life force is so weak tonight…", "I'll take your gear to the afterlife…"],
      beaten: ["*fades into mist* …I'll return at dusk…", "Nooo… the light…"],
      sleeping: ["…zzz… *ghostly whispers* …zzz…", "Even ghosts need rest days… zzz…"],
    },
    arrogant: {
      morning: ["A mere mortal dares to wake up near me?", "I've already flown around the world twice today. You?"],
      day: ["Pathetic. I've seen dragonflies with more drive.", "Do you know who I am? Do your push-ups, peasant."],
      evening: ["The night belongs to dragons. And you're out of time.", "Your feeble efforts amuse me."],
      late: ["Hours left, and you haven't scratched my scales.", "I'll enjoy roasting your HP at midnight."],
      hit: ["A scratch. On MY scales?!", "Hmph. Beginner's luck.", "You dare?!"],
      crit: ["WHAT WAS THAT?! My magnificent scales!", "IMPOSSIBLE! No mortal hits that hard!"],
      combo: ["Enough! I command you to stop!", "How is a human this fast?!"],
      idle: ["I'm waiting. Dragons hate waiting.", "Are you… resting? In MY presence?", "My treasure grows while you sit there."],
      nervous: ["Perhaps I'll… allow you to win. Out of pity.", "This is not how dragon stories end!"],
      cocky: ["Your gear will look lovely in my hoard.", "One more loss, mortal. Then I feast on your loot."],
      beaten: ["*crashes down* …this never happened.", "Tell no one of this."],
      sleeping: ["Zzz… *smoke puffs* …zzz…", "*sleeps on a pile of gold*"],
    },
    dramatic: {
      morning: ["BEHOLD! The dawn of your DOOM!", "Another day! Another chance for me to TRIUMPH!"],
      day: ["The prophecy foretold you'd skip leg day!", "I sense… great laziness in you!"],
      evening: ["As darkness falls, my POWER RISES!", "The stars align… against your streak!"],
      late: ["THE HOUR IS NIGH! MIDNIGHT APPROACHES!", "Your fate is SEALED! …unless you do your quests."],
      hit: ["You DARE strike the Deadline Reaper?!", "A minor setback in my GRAND PLAN!", "Ugh! My robes!"],
      crit: ["NOOOO! My phylactery! My dignity!", "This… this is a TRAGEDY!"],
      combo: ["The sheer AUDACITY of these combos!", "Cease this relentless ASSAULT!"],
      idle: ["The silence… it's DEAFENING!", "Your quests cry out for a HERO! Where is one?!", "I've had time to write three villain monologues."],
      nervous: ["Wait! Let me deliver my final speech first!", "This wasn't in the prophecy!"],
      cocky: ["Your life hangs by a THREAD!", "Soon your gear joins my ETERNAL COLLECTION!"],
      beaten: ["*dramatically collapses* Remember… me…", "Defeated… but my LEGEND lives on!"],
      sleeping: ["Zzz… *dramatic snoring* …zzz…", "Even villains need their beauty sleep… zzz…"],
    },
  };

  /* Personal lines use your real data. {placeholders} are filled in; lines with missing data are skipped. */
  const PERSONAL = [
    { need: 'forfeit', l: "Can't wait to watch you do {forfeit}." },
    { need: 'forfeit', l: '{forfeit}? Better start practicing for that.' },
    { need: 'streak', l: '{streak} days in a row? Cute. It ends today.' },
    { need: 'streak', l: 'That {streak}-day streak looks very breakable.' },
    { need: 'reward', l: 'No {reward} for you tonight.' },
    { need: 'reward', l: 'Imagine earning {reward}. Could never be you.' },
    { need: 'stat', l: '{stat} level {statLv}? I\'ve seen goblins with more.' },
    { need: 'left', l: '{left} quests left and you\'re just looking at me?' },
    { need: 'name', l: 'Hey {name}, the couch misses you. Go sit. I\'ll wait.' },
  ];
  const SAVAGE = {
    personal: [
      { need: 'forfeit', l: '{forfeit}. Tomorrow. I\'ll be watching every rep.' },
      { need: 'name', l: 'Your hero is embarrassed of you, {name}.' },
      { need: 'pet', l: 'Even your {pet} believes in me more than you.' },
      { need: 'why', l: '"{why}"? Doesn\'t look like it from here.' },
      { need: 'left', l: '{left} quests. You\'ll quit after one. Watch.' },
    ],
    idle: ['Wow. Still nothing. Honestly impressive.', 'Your future self is disappointed.', 'Every minute you wait, I get stronger. Thanks!'],
    hit: ['That\'s it? My grandma hits harder.', 'Was that a workout or a stretch?'],
    greet: ['Oh, it\'s you. The one who "starts tomorrow".', 'Ready to give up again today?'],
  };

  const recent = [];
  function choose(lines) {
    const fresh = lines.filter(l => !recent.includes(l));
    const l = (fresh.length ? fresh : lines)[Math.floor(Math.random() * (fresh.length || lines.length))];
    recent.push(l); if (recent.length > 14) recent.shift();
    return l;
  }
  function fill(line, ctx) { return line.replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? ''); }
  function personalLines(ctx, savage) {
    const pool = savage ? [...PERSONAL, ...SAVAGE.personal] : PERSONAL;
    return pool.filter(p => ctx[p.need] != null && ctx[p.need] !== '' && ctx[p.need] !== 0).map(p => fill(p.l, ctx));
  }

  /* situation: morning|day|evening|late|hit|crit|combo|idle|nervous|cocky|beaten|sleeping */
  const SICK_LINES = [
    'Ugh… not fair, I wanted to fight today… *sniff*',
    '*achoo!* Don\'t look at me. I\'m on sick leave too.',
    'Get better fast, {name}. I want a fair fight. *cough*',
    'Fine. Truce. Drink your water. *blows nose*',
    'Even villains need soup days… *shivers*',
    'You rest, I rest. Tomorrow we fight. Deal?',
  ];
  function line(situation, ctx) {
    const mode = ctx.mode || 'normal';
    if (mode === 'off') return null;
    // Sick day: the enemy got sick too and is grumpy about it.
    if (situation === 'sick') return fill(choose(SICK_LINES), ctx);
    const savage = mode === 'savage';
    const set = LINES[PERSONALITY[ctx.tier] || 'silly'];
    const greet = ['morning', 'day', 'evening', 'late'].includes(situation);
    // Personal lines mix into greetings, idle pokes and cocky moments.
    if (greet || situation === 'idle' || situation === 'cocky') {
      const personal = personalLines(ctx, savage);
      if (personal.length && Math.random() < (savage ? 0.5 : 0.25)) return choose(personal);
      if (savage && Math.random() < 0.35) return choose(greet ? SAVAGE.greet : situation === 'idle' ? SAVAGE.idle : set[situation]);
    }
    if (savage && situation === 'hit' && Math.random() < 0.3) return choose(SAVAGE.hit);
    return fill(choose(set[situation] || set.day), ctx);
  }
  function greetSituation(hour) { return hour < 11 ? 'morning' : hour < 17 ? 'day' : hour < 21 ? 'evening' : 'late'; }
  const count = () => Object.values(LINES).reduce((n, p) => n + Object.values(p).reduce((a, l) => a + l.length, 0), 0) + PERSONAL.length + SAVAGE.personal.length + SAVAGE.idle.length + SAVAGE.hit.length + SAVAGE.greet.length;

  /* ---------- your pet's voice: answers the enemy, cheers, reminds you ---------- */
  const PET_LINES = {
    dog:     { reply: ['Woof! Leave my hero alone!', 'Grrr… *bark bark*!', 'Don\'t listen to it, {name}! Let\'s GO!'], cheer: ['WOOF! Good job, {name}!', '*happy tail wagging*', 'Again! Again!'],
               remind: ['is waiting by the door… quest time?', 'brought you your shoes. Hint hint.', 'wants to go on an adventure with you!'] },
    slime:   { reply: ['Blub! *wobbles angrily*', 'Bloop bloop! You\'re mean!', 'Blub… {name} is strong, blub!'], cheer: ['Blub blub! *jiggles happily*', 'BLOOP! Nice one!', '*bounces around*'],
               remind: ['is wobbling impatiently. Blub?', 'made a puddle of worry. Quests?', 'is jiggling at your door. Blub!'] },
    cat:     { reply: ['*yawns at you* Boring.', 'Hiss. My human could beat you asleep.', 'Meow. Talk is cheap, villain.'], cheer: ['Purr… acceptable.', '*slow blink* Well done.', 'Mrrp! Fine, I\'m impressed.'],
               remind: ['knocked your phone off the table. Do your quests.', 'is judging you from the couch.', 'is staring at you. Quest. Now.'] },
    owl:     { reply: ['Hoo! A wise hero ignores such noise.', 'Statistically, you will lose. Hoo.', 'Hoo hoo, {name} has studied your weakness.'], cheer: ['Hoo! Knowledge is power!', 'A wise move, {name}.', 'Hoo-ray!'],
               remind: ['says: small steps today, big results tomorrow. Hoo.', 'has prepared your quest list. Hoo.', 'reminds you: discipline beats motivation.'] },
    dragon:  { reply: ['RAWR! Say that again and I\'ll toast you!', '*puffs smoke* Watch it!', 'My hero eats villains for breakfast!'], cheer: ['RAWR! Burn it down, {name}!', '*happy fire sneeze*', 'Hot streak! Literally!'],
               remind: ['is breathing small fires. Quest time!', 'is ready to burn some excuses.', 'wants a battle. RAWR!'] },
    fox:     { reply: ['Hehe, foxes don\'t fall for tricks.', '*giggles* You\'re all bark, no bite.', 'My hero is cleverer than you!'], cheer: ['Foxy move, {name}!', '*spins happily*', 'Hehe, too easy!'],
               remind: ['hid a reward somewhere… go find it with a quest!', 'is grinning mysteriously. Quests?', 'thinks you\'re too clever to skip today.'] },
    turtle:  { reply: ['Slow… and… steady… beats you.', '*retreats into shell* …rude.', 'We\'ll… get there… villain.'], cheer: ['Nice… very nice…', '*slow happy nod*', 'Steady wins… the race…'],
               remind: ['says: one quest at a time. Slowly.', 'is slowly walking to you… quest?', 'believes in you. Slowly. Steadily.'] },
    bunny:   { reply: ['Hop hop! Can\'t catch us!', 'You\'re too SLOW! Hehe!', '*thumps foot angrily*'], cheer: ['HOP HOP HOORAY!', '*zooms in circles*', 'Faster, {name}! Faster!'],
               remind: ['is bouncing off the walls. Quest time!', 'can\'t sit still. Go go go!', 'zoomed in to remind you: QUESTS!'] },
    drone:   { reply: ['ERROR: villain logic invalid.', 'Beep. Threat level: low.', 'Analysis: {name} wins. Beep boop.'], cheer: ['QUEST COMPLETE. Efficiency: excellent.', 'Beep boop! Good job!', '*happy whirring*'],
               remind: ['ALERT: quests pending. Beep.', 'detected 0 quests done today. Please fix.', 'has calculated: now is a good time.'] },
    phoenix: { reply: ['I have risen from worse than you.', 'Your words turn to ash.', '*flares brightly* Silence!'], cheer: ['Rise, {name}! Rise!', '*sings a fiery song*', 'Burning bright today!'],
               remind: ['is glowing softly… your quests await.', 'says: every day is a new rebirth.', 'is waiting to rise with you today.'] },
  };
  const PET_FORMS = { dog: ['Puppy', 'Wolf Pup', 'Spirit Wolf'], slime: ['Pet Slime', 'Jelly Knight', 'King Slime'], cat: ['Cat', 'Shadow Cat', 'Nekomata'], owl: ['Owl', 'Scholar Owl', 'Arcane Owl'],
    dragon: ['Baby Dragon', 'Drake', 'Ember Dragon'], fox: ['Kit', 'Spirit Fox', 'Four-Tail Kitsune'], turtle: ['Turtle', 'Shell Guard', 'Ancient Tortoise'], bunny: ['Bunny', 'Swift Hare', 'Moon Rabbit'],
    drone: ['Drone Bot', 'Scout Mech', 'Titan Core'], phoenix: ['Phoenix Chick', 'Firebird', 'Phoenix'] };
  const PET_ICONS = { dog: '🐶', slime: '🟢', cat: '🐱', owl: '🦉', dragon: '🐲', fox: '🦊', turtle: '🐢', bunny: '🐰', drone: '🤖', phoenix: '🔥' };
  /* Used by the reminder notifications too (they run on the server). */
  function petInfo(id, pet) { const f = (PET_FORMS[id] || PET_FORMS.dog)[pet && pet.level >= 10 ? 2 : pet && pet.level >= 5 ? 1 : 0]; return { name: (pet && pet.name) || f, icon: PET_ICONS[id] || '🐾' }; }
  function petLine(id, situation, ctx = {}) {
    const set = PET_LINES[id] || PET_LINES.dog;
    return fill(choose(set[situation] || set.cheer), ctx);
  }
  return { line, greetSituation, count, petLine, petInfo };
})();
