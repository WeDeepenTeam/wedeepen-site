/**
 * start-pages.mjs — short, ad-matched membership pages at /membership/start/<slug>/.
 *
 * Why (René, Nov 24, 2026): Clarity showed 2 of 3 ad visitors never scroll the long practice page.
 * Each page opens on one pain, with three member videos right under it (the most-tapped thing on
 * the practice page, Clarity Nov 21-24),, in the words people use when they arrive (the same lines as the
 * checkout story and the phone quiz), then: the turn → member proof → how it works → the offer.
 * About five phone screens. Each page is matched to the Meta pain-clip ads on that theme.
 * Copy pre-approved by Christina (via René, Nov 24). Voice rules: no diagnosis, no outcome promises,
 * trial line verbatim, no session day named.
 *
 * Build: node scripts/start-pages.mjs  (writes membership/start/<slug>/index.html; never edit those by hand)
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';

const TRIAL = 'Your first 14 days are free. After that it&rsquo;s $99/month, our founding member rate. Cancel anytime.';

export const PAGES = [
  {
    slug: 'dating',
    group: 'Start Dating',
    title: 'Dating again, and it&rsquo;s so different now | WeDeepen',
    description: 'Dating again after years away? Practice it live with expert faculty and people doing the same work. 14 days free, then $99/month.',
    h1: '&ldquo;I&rsquo;m dating again and it&rsquo;s so <em>different</em> now.&rdquo;',
    sub: 'Apps. Texts you can&rsquo;t read. A pace nobody explained. It&rsquo;s not that you&rsquo;re doing something wrong. Nobody teaches this part.',
    turnH2: 'Dating is a skill. <em>So is love.</em>',
    turnP: 'WeDeepen is where you practice it, out loud, with expert faculty and people who are in it too. Come solo, dating, or partnered.',
    practice: [
      'Know what you&rsquo;re looking for, and say it early.',
      'Tell real interest from mixed signals.',
      'Keep your heart open without losing yourself.',
      'Ask the questions most people wait months to ask.',
    ],
    videos: 'gabby-intimacy sara-coolest-people hannah-space-for-you',
  },
  {
    slug: 'desire',
    group: 'Start Desire',
    title: 'More like roommates than lovers? | WeDeepen',
    description: 'Desire, play and real conversation, practiced live with expert faculty. Come together or on your own. 14 days free, then $99/month.',
    h1: '&ldquo;We feel more like roommates than <em>lovers.</em>&rdquo;',
    sub: 'In the beginning, desire runs on novelty. Years in, it runs on what you practice. Most of us were never shown how.',
    turnH2: 'Desire is a skill. <em>You can practice it.</em>',
    turnP: 'In live sessions, expert faculty work through members&rsquo; real questions about desire, trust and feelings. Come together, or come on your own.',
    practice: [
      'Miss each other, and reunite.',
      'See your partner through new eyes.',
      'Build something together.',
      'Ask for what you want, out loud.',
    ],
    videos: 'beth-gift gabby-intimacy matt-same-team',
  },
  {
    slug: 'fight',
    group: 'Start Same Fight',
    title: 'The same fight, again? | WeDeepen',
    description: 'Practice repair, real conversation and the skills underneath, live with expert faculty. 14 days free, then $99/month.',
    h1: '&ldquo;We keep having the <em>same fight.</em>&rdquo;',
    sub: 'Different day, same argument. It&rsquo;s not that you&rsquo;re doing something wrong. It&rsquo;s the gap between learning it and living it.',
    turnH2: 'Repair is a skill. <em>So is love.</em>',
    turnP: 'WeDeepen is a practice room, not a library: live sessions with expert faculty, real questions, and people doing the same work.',
    practice: [
      'Have hard conversations without losing the connection.',
      'Repair conflict before hurt turns into distance.',
      'Tell a rough patch from a repeating pattern.',
      'Ask one question when something stings: what part of this is mine?',
    ],
    videos: 'matt-same-team cara-11-months bo-friends-open-heart',
  },
  {
    slug: 'stay',
    group: 'Start Stay Or Go',
    title: 'Not sure whether to stay or go? | WeDeepen',
    description: 'Get clear with expert faculty and people doing the same work. No verdicts, real practice. 14 days free, then $99/month.',
    h1: '&ldquo;I don&rsquo;t know if I should <em>stay or go.</em>&rdquo;',
    sub: 'Nobody can answer that for you, and nobody here will try. What you can do is get clear, with people who&rsquo;ve been there.',
    turnH2: 'Clarity is a skill. <em>You can practice it.</em>',
    turnP: 'No attachment to outcome. Growth comes first. In live sessions, expert faculty work through members&rsquo; real questions, and you can share or just listen.',
    practice: [
      'Tell a rough patch from a repeating pattern.',
      'Notice where you&rsquo;re shrinking to make it work.',
      'Ask one question when something stings: what part of this is mine?',
      'Speak up about needs and boundaries, sooner.',
    ],
    videos: 'cara-11-months hannah-space-for-you beth-belonging',
  },
  // Added Nov 29, 2026 (René): every Meta pain-clip ad that still pointed at /membership/practice/ gets a page
  // that continues its story. Practice-page pain ads: ~$280, ~320 page loads, 0 trials (Nov 19-29).
  // Copy drafted by Claude in Christina's voice from the ads' own words; NEEDS Christina's approval before merge.
  {
    // Ads: T1 Betrayal, P19 Sweetheart Lied, T2 Three Stages
    slug: 'trust',
    group: 'Start Trust',
    title: 'Lied to once, so you armored up? | WeDeepen',
    description: 'Armor protects you. It also keeps love out. Practice taking it off, live with expert faculty and people who get it. 14 days free, then $99/month.',
    h1: '&ldquo;I got <em>lied to</em>, so I armored up.&rdquo;',
    sub: 'Armor protects you. It also keeps love out. Taking it off happens a little at a time, and it goes better with people who get it.',
    turnH2: 'Trust is a skill. <em>So is love.</em>',
    turnP: 'Most of us start out open. Then we get hurt and armor up. There&rsquo;s a third stage, and it can be learned: skilled love. WeDeepen is where you practice it, with expert faculty and people who&rsquo;ve been there. Come solo, dating, or partnered.',
    practice: [
      'Notice when the armor goes up, and what it&rsquo;s protecting.',
      'Take it off a little at a time, at your own pace.',
      'Tell a real red flag from an old hurt talking.',
      'Say what you feel without making it an accusation.',
    ],
    videos: 'justin-strangers beth-gift hannah-space-for-you',
  },
  {
    // Ads: T4 Not Chosen, T5 Choose Yourself
    slug: 'chosen',
    group: 'Start Chosen',
    title: 'Not chosen doesn&rsquo;t mean not lovable | WeDeepen',
    description: 'Practice choosing yourself, live with expert faculty and people doing the same work. Come solo, dating, or partnered. 14 days free, then $99/month.',
    h1: '&ldquo;I keep <em>not being chosen.</em>&rdquo;',
    sub: 'Not chosen doesn&rsquo;t mean not lovable. Sometimes the other person just isn&rsquo;t available. The ache is real, and you don&rsquo;t have to sit with it alone.',
    turnH2: 'Choosing yourself is a skill. <em>You can practice it.</em>',
    turnP: 'Choosing yourself invites people to rise up and meet you, or to get out of the way. Inside WeDeepen, we practice it out loud, with expert faculty and people doing the same work.',
    practice: [
      'Feel the ache without making it mean you&rsquo;re unlovable.',
      'Stop trying harder to be liked, and start choosing yourself.',
      'Say what you want early, and mean it.',
      'Tell real interest from mixed signals.',
    ],
    videos: 'hannah-space-for-you beth-belonging sara-coolest-people',
  },
  {
    // Ads: T3 Losing Yourself, T6 Willing To Break Up
    slug: 'yourself',
    group: 'Start Yourself',
    title: 'Shrinking to keep the peace? | WeDeepen',
    description: 'You can love someone fully and still keep yourself. Practice it live with expert faculty and people who&rsquo;ve been there. 14 days free, then $99/month.',
    h1: '&ldquo;I keep <em>shrinking</em> to keep the peace.&rdquo;',
    sub: 'Don&rsquo;t be too much. Don&rsquo;t say it yet. Little by little, there&rsquo;s less of you in the room. You can love someone fully and still keep yourself.',
    turnH2: 'Staying yourself in love is a skill. <em>You can practice it.</em>',
    turnP: 'Real love puts growth first. Inside WeDeepen, you practice saying the thing out loud, in a room where being &ldquo;too much&rdquo; is welcome.',
    practice: [
      'Notice where you&rsquo;re shrinking to make it work.',
      'Say the thing out loud, sooner.',
      'Tell growing from shrinking.',
      'Speak up about needs and boundaries, with kindness.',
    ],
    videos: 'bo-friends-open-heart beth-belonging cara-zoom-calls',
  },
  {
    // Ads: D2 I Love My Own Company, D3 Lived Alone, P06 Shadow Of Myself, P08 Rise Again
    slug: 'after',
    group: 'Start After',
    title: 'The relationship ended. Who are you now? | WeDeepen',
    description: 'Meet yourself again, with expert faculty and people asking the same questions. Nobody rebuilds alone here. 14 days free, then $99/month.',
    h1: '&ldquo;The relationship ended. <em>Who am I now?</em>&rdquo;',
    sub: 'After a long relationship, the Saturdays can feel very quiet. That space is where you meet yourself again, and that person is worth getting to know.',
    turnH2: 'Rising again is a practice. <em>Nobody does it alone here.</em>',
    turnP: 'Heartbreak can break you down, or it can refine you. Inside WeDeepen, you find out who you are on your own, with expert faculty and people asking the same questions. Come solo, dating, or partnered.',
    practice: [
      'Learn from what happened, without blaming yourself.',
      'Get to know who you are on your own.',
      'Build a circle of people who get it.',
      'Open your heart again, at your own pace.',
    ],
    videos: 'shailzah-friends cara-11-months gabby-intimacy',
  },
  {
    // Ads: A1 Date Your Parents, T7 Same Person, T8 Not Good At This, P18 No Laughter, P13 Studied Love
    slug: 'pattern',
    group: 'Start Pattern',
    title: 'New person, same ending? | WeDeepen',
    description: 'Patterns are learnable. Study love live with expert faculty and people doing the same work. 14 days free, then $99/month.',
    h1: '&ldquo;New person. <em>Same ending.</em>&rdquo;',
    sub: 'Most of what we do in love, we learned before we were 12. That isn&rsquo;t bad luck, and it isn&rsquo;t a life sentence. Patterns are learnable.',
    turnH2: 'Patterns are learnable. <em>So is love.</em>',
    turnP: 'You study everything else that matters to you. WeDeepen is where you study love: live sessions with expert faculty, real questions, and people who notice when you grow.',
    practice: [
      'See the pattern while it&rsquo;s happening, not months later.',
      'Notice what love sounded like growing up, and what you choose now.',
      'Practice a new move where the old one used to be.',
      'Tell a rough patch from a repeating pattern.',
    ],
    videos: 'matt-same-team justin-strangers cara-11-months',
  },
];

// Member words for the proof section, picked per page so they answer that page's pain (René, Nov 29, 2026).
// Exact words from filmed WeDeepen community testimonials (Drive: Love Immersion Testimonials), lightly trimmed (…);
// event names left out per the voice rules. Needs Christina's OK before merge.
// Conversion copy v2 (René, Nov 30, 2026): each page names WHY the pain keeps happening, then shows the
// practice is a gateway, not a one-off fix: the same skill reaches dating, conflict, family, friends, work.
// Voice rules: no diagnosis of the reader, no outcome promises, trial line verbatim, no session day named.
// /membership/practice/ (René, Dec 4, 2026): where the Perel-adjacent and lookalike Meta ads land. It was a copy of
// the homepage (build-membership.mjs, Nov 19); now it is its own page built like the start pages, so these visitors
// get the same "See how it works" walk-through. Matched to the Perel ad angle (live, real people, two-way; never
// name Esther Perel). Attribution unchanged: GA4 group 'Membership Practice', utm_content prefixed "practice_".
export const PRACTICE = {
  slug: 'practice',
  path: 'membership/practice/',
  group: 'Membership Practice',
  variant: 'practice',
  utmPrefix: 'practice',
  utmCampaign: 'perel_membership',
  title: 'You&rsquo;ve read the books. Now practice it, live. | WeDeepen',
  description: 'Books and podcasts can&rsquo;t hear you. Bring your real question to live sessions with expert faculty and real people. 14 days free, then $99/month.',
  h1: '&ldquo;I&rsquo;ve read the books. I&rsquo;ve heard the podcasts. <em>Now what?</em>&rdquo;',
  sub: 'Insight is a good start. But a book can&rsquo;t answer your question, and a video can&rsquo;t hear you. Love changes when you practice it with real people.',
  turnH2: 'Ask your real question. <em>Live.</em>',
  turnP: 'WeDeepen is a live membership. Christina Weber and expert faculty work through members&rsquo; real questions on Zoom, and you practice with people doing the same work. Come solo, dating, or partnered.',
  practice: [
    'Say the real thing, kindly, before it builds up.',
    'Keep desire alive in a long relationship.',
    'Repair after a fight, instead of keeping score.',
    'Know what you want, and ask for it out loud.',
  ],
  videos: 'cara-11-months beth-gift matt-same-team',
};

const MORE = {
  practice: {
    whyH2: 'Knowing isn&rsquo;t <em>the same as doing.</em>',
    whyP: 'Most of us already know a lot about love. We can name the patterns. We nod along to the episode. Then the real moment comes, at home or on a date, and we do what we&rsquo;ve always done. What changes things is practice: saying the real thing out loud, getting it a little wrong, and trying again with people who get it.',
    bigH2: 'Real people, <em>not an audience.</em>',
    bigP: 'Courses end. This doesn&rsquo;t. Inside the membership:',
    big: ['Live Love Masterminds, where your question can be the one the faculty work on.', 'Ask the Experts: post a question and get an answer from our faculty.', 'A private member community for dating, sex, conflict and everything in between.', 'A Sunday Dare each week, so the practice leaves the screen.'],
  },
  trust: {
    whyH2: 'Armor works. <em>That&rsquo;s the catch.</em>',
    whyP: 'After a betrayal, the guard goes up for a good reason: it keeps the next hurt out. It also keeps out the closeness we actually want. The text we don&rsquo;t send. The question we don&rsquo;t ask. The person we test instead of trust. Time alone rarely takes armor down. Practice does, a little at a time.',
    bigH2: 'It doesn&rsquo;t stop at <em>trust.</em>',
    bigP: 'The same armor shows up everywhere. As it comes off, members notice the change in places they didn&rsquo;t expect:',
    big: ['How you date: choosing people who can meet you, not people who are safe to keep at a distance.', 'How you fight: saying what hurt, instead of building a case.', 'How you let friends in, and let yourself be helped.', 'How you ask for what you want, out loud.'],
  },
  chosen: {
    whyH2: 'Shrinking to be chosen <em>rarely works.</em>',
    whyP: 'When we don&rsquo;t feel chosen, most of us try harder to be likeable. Agree more. Ask for less. Wait longer. It feels like effort. Mostly it teaches people that our needs can wait. Choosing yourself is the other way, and it&rsquo;s a skill you can practice.',
    bigH2: 'It doesn&rsquo;t stop at <em>dating.</em>',
    bigP: 'Choosing yourself is one skill with a long reach. Members practice it in:',
    big: ['Saying what you want early, instead of hoping someone guesses.', 'Boundaries with family, friends and work, kindly and clearly.', 'Telling real interest from attention.', 'Being &ldquo;too much&rdquo; in a room that welcomes it.'],
  },
  yourself: {
    whyH2: 'Keeping the peace <em>has a cost.</em>',
    whyP: 'Not saying it feels safer in the moment. Over months it adds up: fewer of your own plans, your friends, your fun, your voice. Then one day the relationship feels small, and so does the life inside it. Nobody decided that. It happened one swallowed sentence at a time.',
    bigH2: 'It doesn&rsquo;t stop at <em>your relationship.</em>',
    bigP: 'Learning to stay yourself in love changes how you show up everywhere:',
    big: ['Speaking up at work and with family, not just at home.', 'Keeping your friends, plans and joy when you fall for someone.', 'Telling growing from shrinking, before it costs years.', 'Choosing relationships where you don&rsquo;t have to contort to fit.'],
  },
  after: {
    whyH2: 'Quiet isn&rsquo;t <em>empty.</em>',
    whyP: 'After a long relationship, most of us either rush to fill the space or close it off. Both skip the part that matters: finding out who you are on your own, and what you actually want next. That part goes better with people around you than alone.',
    bigH2: 'It doesn&rsquo;t stop at <em>healing.</em>',
    bigP: 'Rebuilding is the doorway. For members, it leads into:',
    big: ['Knowing what you want before you date again, and saying it early.', 'A circle of people who get it, between sessions too.', 'Learning from what happened, without blaming yourself.', 'Opening your heart again, at your own pace.'],
  },
  pattern: {
    whyH2: 'It isn&rsquo;t bad luck. <em>It&rsquo;s practice.</em>',
    whyP: 'Most of what we do in love, we practiced for years before we chose anyone: in the homes we grew up in, in the first heartbreak, in the stories we told ourselves after. New person, old moves. Insight alone rarely changes that. Reps do.',
    bigH2: 'It doesn&rsquo;t stop at <em>who you pick.</em>',
    bigP: 'Change the pattern and it changes more than your next relationship:',
    big: ['How you fight, and how you repair after.', 'How you ask for what you want.', 'How you read people early, before months go by.', 'How you show up as a partner, a friend and a parent.'],
  },
  dating: {
    whyH2: 'The rules changed. <em>Nobody sent the memo.</em>',
    whyP: 'Apps, texting, pace, what to say when. Most of us learned dating once, years ago, and then the world moved. Doing it alone means guessing. Doing it with people who are in it too means comparing notes, out loud, week after week.',
    bigH2: 'It doesn&rsquo;t stop at <em>dating.</em>',
    bigP: 'Dating is where most people start. It&rsquo;s rarely where they stop:',
    big: ['Knowing what you want, and choosing it.', 'A life that feels full whether you&rsquo;re dating or not.', 'The skills that make the next relationship last: repair, desire, real conversation.', 'Friends who are doing the same work.'],
  },
  desire: {
    whyH2: 'Desire doesn&rsquo;t die of old age. <em>It dies of unrepaired moments.</em>',
    whyP: 'Small ruptures that never got talked about. Requests that never got made. Years of running a household together. None of it means anything is broken. It means desire needs different practice now than it did at the start.',
    bigH2: 'It doesn&rsquo;t stop at <em>the bedroom.</em>',
    bigP: 'The practice that brings desire back touches the whole relationship:',
    big: ['Repair, so trust has somewhere to come back to.', 'Asking for what you want without it becoming a fight.', 'Seeing your partner, and being seen, again.', 'Playing together again.'],
  },
  fight: {
    whyH2: 'It&rsquo;s rarely about <em>the dishes.</em>',
    whyP: 'Most repeating fights aren&rsquo;t about the topic. They&rsquo;re a pattern two people fall into. And when we&rsquo;re triggered, the tools we know go offline. That&rsquo;s why repair takes practice, over and over, before the moment you need it.',
    bigH2: 'It doesn&rsquo;t stop at <em>the fight.</em>',
    bigP: 'Repair is a skill you use far beyond one argument:',
    big: ['Hard conversations at work and with family, too.', 'Naming what&rsquo;s working, not just what&rsquo;s wrong.', 'Making room for desire again, once trust has somewhere to land.', 'Sharing power, the longest stage of love.'],
  },
  stay: {
    whyH2: 'Stay or go is rarely <em>one question.</em>',
    whyP: 'Underneath it are a dozen smaller ones. What&rsquo;s mine, and what&rsquo;s theirs? What&rsquo;s fixable? What do I keep tolerating? What do I actually want? Answering them alone at 2am rarely gets anywhere. Answering them out loud, with people who&rsquo;ve faced the same question, is a different experience.',
    bigH2: 'It doesn&rsquo;t stop at <em>this decision.</em>',
    bigP: 'Whatever you decide, what you practice here goes with you:',
    big: ['Hearing what you already know.', 'Speaking up about needs and boundaries, sooner.', 'Telling a rough patch from a repeating pattern.', 'Choosing yourself, in or out of the relationship.'],
  },
};

const SLATES = {
  practice: [
    { text: 'There was still so much uncertainty, so much pressure, and we couldn&rsquo;t figure out how to unpack that&hellip; Now I have that missing piece. So much relief.', who: 'Laurie K., WeDeepen community' },
    { text: 'Some people told me, &ldquo;You look different now. You are holding your head up high and you have so much confidence.&rdquo;', who: 'Sara, WeDeepen community' },
  ],
  trust: [
    { text: 'We didn&rsquo;t know each other. One person trusted another person, and then another person trusted another person, and before you know it everybody was learning to love each other and trust each other.', who: 'Allan, WeDeepen community' },
    { text: 'I challenged myself with letting go, grounding, being open, being in connection&hellip; It was such a safe place to really, really go for it and receive all of the love that was coming at me.', who: 'Dorota, WeDeepen community' },
  ],
  chosen: [
    { text: 'There&rsquo;s this new reclamation of claiming my worth, and knowing how worthy I am to receive the rich, deep, passionate love that I&rsquo;ve longed for so long.', who: 'Hannah, WeDeepen community' },
    { text: 'Some people told me, &ldquo;You look different now. You are holding your head up high and you have so much confidence.&rdquo;', who: 'Sara, WeDeepen community' },
  ],
  yourself: [
    { text: 'I had this identity that told me I needed to be masculine and control the relationship&hellip; Now I understand that I can be me. I don&rsquo;t have to be somebody.', who: 'Bo L., WeDeepen community' },
    { text: 'A safe space to explore those concepts, in a way where I can feel seen and heard.', who: 'Matthew, WeDeepen community' },
  ],
  after: [
    { text: 'I made a shift in my dating life, where I had taken a break for quite some time&hellip; I&rsquo;ve just learned so much.', who: 'Sara, WeDeepen community' },
    { text: 'I was able to make new friendships that feel like family. I was able to learn more about myself.', who: 'Josh, WeDeepen community' },
  ],
  pattern: [
    { text: 'What were we taught, from our parents, from our grandparents, around having a healthy, romantic, sexy relationship? Nothing. In fact, we modeled the wrong things.', who: 'Rod &amp; Sujey, WeDeepen community' },
    { text: 'I learned what questions to ask myself about how things are going, so that I can make progress versus ruminating on the situation.', who: 'Josh, WeDeepen community' },
  ],
  dating: [
    { text: 'I just want to see what happens. I just want to have some fun. I just want to practice. And lo and behold, I met somebody who became very special to me.', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'I made a shift in my dating life, where I had taken a break for quite some time.', who: 'Sara, WeDeepen community' },
  ],
  desire: [
    { text: 'How do we be better in our relationship even if there isn&rsquo;t anything &ldquo;wrong&rdquo;? Everything is great, and how do we make it better?', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'Now we can come from this space of: how does our relationship develop even more, and how do we keep evolving?', who: 'Laurie K., WeDeepen community' },
  ],
  fight: [
    { text: 'When we get into any type of conflict, it doesn&rsquo;t really make any sense to us. So we&rsquo;re always wondering what really happened&hellip; It cleared up some of the challenges we didn&rsquo;t even know were there.', who: 'Rod &amp; Sujey, WeDeepen community' },
    { text: 'I feel like I have these tools now to cope better, so that I don&rsquo;t put that on my partner, or on myself.', who: 'Adrienne, WeDeepen community' },
  ],
  stay: [
    { text: 'We were putting so much pressure on ourselves about the long term of our relationship&hellip; Now we&rsquo;re way more relaxed.', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'There was still so much uncertainty, so much pressure, and we couldn&rsquo;t figure out how to unpack that&hellip; Now I have that missing piece. So much relief.', who: 'Laurie K., WeDeepen community' },
  ],
};

const CHECKOUT = '/checkout/?price_id=368281';

// Situation picker (Rene, Dec 8, 2026): in the guide email, people who tapped "which sounds like you?"
// clicked the follow-ups at 8-19%; people who didn't pick clicked at under 2%. Recognizing yourself is the
// moment interest starts, so every start page opens with the same one-tap choice. Picking shows a member's
// words and one thing members practice for that situation (existing approved copy from SLATES / PAGES).
const CHIPS = [
  ['desire', 'We feel like roommates'],
  ['fight', 'The same fight, again'],
  ['stay', 'Stay or go?'],
  ['dating', 'Dating again'],
  ['pattern', 'New person, same ending'],
  ['yourself', 'I keep shrinking'],
  ['after', 'It ended. Who am I now?'],
  ['trust', 'I got lied to'],
  ['chosen', 'Not being chosen'],
  ['practice', 'I&rsquo;ve read the books. Now what?'],
];
const PICK = (p) => {
  const all = [...PAGES, PRACTICE];
  // Six common situations (the email picker's most-picked first), plus this page's own one, shown first.
  const SHOWN = ['desire', 'fight', 'stay', 'dating', 'pattern', 'after'];
  const order = [...CHIPS.filter(([k]) => k === p.slug), ...CHIPS.filter(([k]) => k !== p.slug && SHOWN.includes(k))];
  const chips = order.map(([k, label]) => `        <button type="button" class="sp-chip" data-pick="${k}">${label}</button>`).join('\n');
  const cards = order.map(([k]) => {
    const pg = all.find((x) => x.slug === k);
    const q = SLATES[k][0];
    return `      <div class="sp-pick-card" data-card="${k}" hidden>
        <blockquote class="sp-quote">&ldquo;${q.text}&rdquo;<cite>${q.who}</cite></blockquote>
        <p class="sp-label">One thing members practice here</p>
        <p class="sp-pick-first">${pg.practice[0]}</p>
        <a class="sp-btn" data-cta="pick-see" href="#why" data-see>See how it works &darr;</a>
      </div>`;
  }).join('\n');
  return `    <!-- 1a. Which sounds like you? (situation picker, Dec 8, 2026) -->
    <section class="sp-pick" id="pick">
      <p class="sp-kicker">Which sounds most like you?</p>
      <div class="sp-chips">
${chips}
      </div>
${cards}
    </section>
`;
};



// ---------------------------------------------------------------------------
// Extended pages (René, Nov 29, 2026): the short, pain-matched part stays on top (it is
// what converts), and below it the visitor can keep scrolling through the rest of
// Christina's homepage. Built from membership/b/index.html (the generated homepage copy,
// so run scripts/build-membership.mjs first): the homepage hero is replaced by the
// start sections; everything after it is the homepage as is.
// The start sections are styled by css/start-pages-scoped.css, generated below from
// css/start-pages.css with every rule scoped to .sp-top, so nothing leaks into the homepage.

function scopeCss(css) {
  const out = [];
  const scopeSel = (sel) => sel.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    if (x === 'html') return null;
    if (x === 'body') return '.sp-top';
    if (x === 'main') return '.sp-top .sp-inner';
    if (x.startsWith('*')) return '.sp-top ' + x;
    return '.sp-top ' + x;
  }).filter(Boolean).join(', ');
  const rules = (txt) => txt.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
    sel = sel.trim();
    if (sel.startsWith('/*')) { const end = sel.lastIndexOf('*/'); sel = sel.slice(end + 2).trim(); }
    const scoped = scopeSel(sel);
    return scoped ? `${scoped} { ${body.trim()} }\n` : '';
  });
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let rest = css;
  const media = /@media[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g;
  rest = rest.replace(media, (m, inner) => { out.push(m.slice(0, m.indexOf('{') + 1) + '\n' + rules(inner) + '}'); return ''; });
  return '/* Generated by scripts/start-pages.mjs from css/start-pages.css. Do not edit. */\n'
    + rules(rest)
    + '.sp-top { padding-top: 64px; }\n'
    + '.sp-top .sp-inner { padding-bottom: 24px; }\n'
    + '.sp-top .sp-continue { display: block; text-decoration: none; text-align: center; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; color: #D9B68C; padding: 8px 0 28px; margin: 0; }\n'
    + out.join('\n') + '\n';
}

function replaceOnce(html, re, to, what) {
  if (!re.test(html)) throw new Error('start-pages: could not find ' + what);
  return html.replace(re, to);
}

function extended(p, base) {
  const url = `https://wedeepen.com/${p.path || `membership/start/${p.slug}/`}`;
  let h = base;
  h = replaceOnce(h, /<!-- Generated from index\.html[^>]*-->/, '<!-- Generated by scripts/start-pages.mjs (short pain-matched top + the homepage below it). Edit the PAGES data there or index.html, then run: node scripts/build-membership.mjs && node scripts/start-pages.mjs -->', 'generated note');
  h = replaceOnce(h, /<title>[^<]*<\/title>/, `<title>${p.title}</title>`, 'title');
  h = replaceOnce(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${p.description}">`, 'description');
  h = replaceOnce(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, 'canonical');
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${p.title}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${p.description}">`);
  h = replaceOnce(h, /content_group: 'Membership B', page_variant: 'B'/, `content_group: '${p.group}', page_variant: '${p.variant || 'start_' + p.slug}'`, 'GA4 config');
  h = h.replace(/content_name: 'WeDeepen Membership B'/, `content_name: 'WeDeepen ${p.group}'`);
  h = replaceOnce(h, /<\/head>/, `  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/start-pages-scoped.css?v=4">
  <link rel="stylesheet" href="/css/member-videos.css?v=3">
  <script>try { (window.clarity = window.clarity || function(){(window.clarity.q = window.clarity.q || []).push(arguments)})('set', 'start_page', '${p.slug}'); } catch (e) {}</script>
  <!-- Ad landing page: no site menu (Dec 8, 2026, Rene). Clarity Dec 5-8: the menu button was tapped 67 times on
       these pages and ad visitors wandered to Events, NYE, Podcast... The logo and the page's own buttons stay. -->
  <style>#mobile-toggle, #mobile-nav, #wd-header nav, #wd-header a[href*="network.wedeepen.com"] { display: none !important; }</style>
</head>`, '</head>');
  // Replace the homepage hero with the short, pain-matched sections.
  const top = `<div class="sp-top"><div class="sp-inner">
${SECTIONS(p)}
    <a class="sp-continue" href="#sp-more" data-more>More about WeDeepen &darr;</a>
  </div></div><span id="sp-more"></span>
`;
  h = replaceOnce(h, /<section id="hero"[\s\S]*?(?=\n\s*<!--[^\n]*-->\s*\n\s*<section|\n\s*<section)/, top, 'homepage hero');
  // Ad attribution: checkout links carry the visitor's utm values; utm_content prefixed "start_<slug>".
  h = replaceOnce(h, /<\/body>/, `  <script>
    (function () {
      function ga(ev, params) { try { if (typeof window.gtag === 'function') window.gtag('event', ev, params || {}); } catch (e) {} }
      try {
        var q = new URLSearchParams(location.search);
        var cnt = '${p.utmPrefix || 'start_' + p.slug}' + (q.get('utm_content') ? '_' + q.get('utm_content') : '');
        document.querySelectorAll('a[href^="/checkout/?"]').forEach(function (a) {
          var u = new URL(a.href);
          u.searchParams.set('utm_source', q.get('utm_source') || 'facebook');
          u.searchParams.set('utm_medium', q.get('utm_medium') || 'paid_social');
          u.searchParams.set('utm_campaign', q.get('utm_campaign') || '${p.utmCampaign || 'pain_clips'}');
          u.searchParams.set('utm_content', cnt);
          a.href = u.toString();
        });
      } catch (e) {}
      // How far people get: the start sections, then whether they keep going into the homepage part.
      var seen = {};
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            var k = en.target.getAttribute('data-sp') || en.target.className.replace('sp-', '');
            if (en.isIntersecting && !seen[k]) { seen[k] = 1; ga('start_section_view', { section: k }); }
          });
        }, { threshold: 0.4 });
        document.querySelectorAll('.sp-top section').forEach(function (s) { io.observe(s); });
        var more = document.querySelector('.sp-top + section, .sp-top ~ section');
        if (more) { more.setAttribute('data-sp', 'homepage'); io.observe(more); }
      }
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-more]');
        if (a) { ga('start_see_more'); try { clarity('event', 'start_see_more'); } catch (x) {} }
      }, true);

      // "See how it works" (Dec 4, 2026): glide to the section, or for the bottom bar to the next section
      // below what's on screen, so each tap walks one step further down the page.
      var secs = [].slice.call(document.querySelectorAll('.sp-top section'));
      function nextSection() {
        for (var i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top > 90) return secs[i]; }
        return document.getElementById('offer');
      }
      function glide(el) {
        if (!el) return;
        var y = el.getBoundingClientRect().top + window.pageYOffset - 70;
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (x) { window.scrollTo(0, y); }
      }
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-see]');
        if (!a) return;
        e.preventDefault();
        var pos = a.getAttribute('data-cta') || 'see';
        ga('start_see_how', { cta_position: pos });
        try { clarity('event', 'start_see_how'); } catch (x) {}
        glide(pos === 'sticky-see' ? nextSection() : document.querySelector(a.getAttribute('href')));
      });

      // Situation picker: show the matching card, tag the visit, carry the pick to checkout (utm_term).
      document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-pick]');
        if (!b) return;
        var k = b.getAttribute('data-pick');
        document.querySelectorAll('.sp-chip').forEach(function (c) { c.classList.toggle('is-on', c === b); });
        var shown = null;
        document.querySelectorAll('.sp-pick-card').forEach(function (c) { c.hidden = c.getAttribute('data-card') !== k; if (!c.hidden) shown = c; });
        // Dec 9, 2026 (Rene): on a phone the card opened below the screen, under the bottom bar, so a tap looked
        // like it did nothing (48 dead taps on /membership/practice/ in 24h). Glide just far enough to show it,
        // never so far that the chips' top goes under the header.
        if (shown) {
          (window.requestAnimationFrame || setTimeout)(function () {
            var r = shown.getBoundingClientRect(), bar = document.getElementById('mobile-join-bar');
            var barH = bar && bar.offsetHeight && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0;
            var room = window.innerHeight - barH - 12;
            if (r.bottom <= room) return;
            var dy = Math.min(r.bottom - room, r.top - 80);
            if (dy <= 0) return;
            try { window.scrollBy({ top: dy, behavior: 'smooth' }); } catch (x) { window.scrollBy(0, dy); }
          });
        }
        ga('start_situation_pick', { situation: k, page: '${p.slug}' });
        try { clarity('set', 'situation_pick', k); clarity('event', 'start_situation_pick'); } catch (x) {}
        try {
          document.querySelectorAll('a[href*="/checkout/?"]').forEach(function (a) {
            var u = new URL(a.href, location.href); u.searchParams.set('utm_term', 'pick_' + k); a.href = u.toString();
          });
        } catch (x) {}
      });

      // Bottom bar: "See how it works" until they reach the member stories, then "Start my 14 free days".
      // Runs on DOMContentLoaded, after js/mobile-v2.js (deferred) has rebuilt the bar's inside on phones.
      function setupBar() {
      var bar = document.getElementById('mobile-join-bar'), proof = document.querySelector('.sp-top .sp-proof');
      if (bar && proof) {
        var joinHref = bar.getAttribute('href'), joinHtml = bar.innerHTML, joined = false;
        var mainEl = bar.querySelector('.m2-bar-main');
        bar.setAttribute('href', '#why'); bar.setAttribute('data-cta', 'sticky-see'); bar.setAttribute('data-see', '');
        if (mainEl) mainEl.innerHTML = 'See how it works &darr;'; else bar.innerHTML = 'See how it works &darr;';
        function toJoin() {
          if (joined) return; joined = true;
          bar.setAttribute('href', joinHref); bar.setAttribute('data-cta', 'mobile-sticky'); bar.removeAttribute('data-see');
          bar.innerHTML = joinHtml;
          ga('start_bar_join_shown');
        }
        function check() { if (proof.getBoundingClientRect().top < window.innerHeight * 0.6) toJoin(); }
        window.addEventListener('scroll', check, { passive: true }); check();
      }
      }
      if (document.readyState === 'complete') setupBar(); else document.addEventListener('DOMContentLoaded', setupBar);
    })();
  </script>
</body>`, '</body>');
  return h;
}

const SECTIONS = (p) => {
  const practice = p.practice.map((t) => `          <li>${t}</li>`).join('\n');
  return `    <!-- 1. Their pain, in their words -->
    <section class="sp-hero">
      <p class="sp-kicker">What people tell us when they arrive</p>
      <h1>${p.h1}</h1>
      <p class="sp-sub">${p.sub}</p>
      <!-- "See how it works" first (Rene, Dec 4, 2026). Ad visitors tapped Join within ~15 s without scrolling (3-4%),
           then on the checkout tapped "See what's inside" again and again: the Join tap was really "tell me more".
           The main button now walks them through this page; the Join buttons further down (and the small link
           below) go to checkout. Taps here don't fire Meta InitiateCheckout (not a /checkout/ link). -->
      <a class="sp-btn" data-cta="hero-see" href="#why" data-see data-more>See how it works &darr;</a>
      <a class="sp-reassure" data-cta="hero-reassure" href="#offer" data-see>Free for 14 days &middot; Camera off is fine &middot; Cancel anytime</a>
      <a class="sp-ready" data-cta="hero" href="${CHECKOUT}">Ready? Start your 14 free days &rarr;</a>
    </section>

${PICK(p)}
    <!-- 1b. Why it keeps happening (teach before the ask) -->
    <section class="sp-turn sp-why" id="why">
      <h2>${MORE[p.slug].whyH2}</h2>
      <p>${MORE[p.slug].whyP}</p>
    </section>

    <!-- 2. The turn -->
    <section class="sp-turn" id="turn">
      <p class="sp-kicker">Love is a trainable skill</p>
      <h2>${p.turnH2}</h2>
      <p>${p.turnP}</p>
      <p class="sp-label">What you practice</p>
      <ul class="sp-list">
${practice}
      </ul>
    </section>

    <!-- 2b. The gateway: the same practice reaches far beyond this one pain -->
    <section class="sp-turn sp-big">
      <p class="sp-kicker">Bigger than one problem</p>
      <h2>${MORE[p.slug].bigH2}</h2>
      <p>${MORE[p.slug].bigP}</p>
      <ul class="sp-list">
${MORE[p.slug].big.map((t) => `          <li>${t}</li>`).join('\n')}
      </ul>
      <a class="sp-btn" data-cta="mid" href="${CHECKOUT}">Start my 14 free days &rarr;</a>
    </section>

    <!-- 3. Proof: what changed, in their own words (matched to this page's pain), then the video row -->
    <section class="sp-proof">
      <p class="sp-kicker">In their own words</p>
      <h2>What changed for people <em>in our community</em></h2>
${SLATES[p.slug].map((q) => `      <blockquote class="sp-quote">&ldquo;${q.text}&rdquo;<cite>${q.who}</cite></blockquote>`).join('\n')}
      <p class="sp-label sp-label-c">Hear more from the community</p>
      <div class="mv-row" data-mv-grid data-mv-compact data-mv-pick="${p.videos}"></div>
      <p class="sp-rating"><span aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span> 5.0 from 26 Google reviews</p>
    </section>

    <!-- 3b. Give it time: a practice, not a quick fix -->
    <section class="sp-how sp-time">
      <p class="sp-kicker">Bonds build best over time</p>
      <h2>A practice, <em>not a quick fix.</em></h2>
      <p class="sp-note sp-note-l">Nobody changes how they love in one session, and we won&rsquo;t pretend otherwise. What changes things is reps: showing up, hearing other people&rsquo;s questions, trying the Sunday Dare, saying one true thing out loud. Here&rsquo;s how to use your first 14 days:</p>
      <div class="sp-steps">
        <div><b>Day one</b><span>Say hi in the member community, or just look around. Watch a recent Love Mastermind recording.</span></div>
        <div><b>Your first live session</b><span>Camera off is fine. Listen first. You&rsquo;ll hear your own question in someone else&rsquo;s.</span></div>
        <div><b>Your first Sunday Dare</b><span>One small, brave thing to try with a real human, so the idea leaves the screen.</span></div>
        <div><b>Week two</b><span>Ask your own question in Ask the Experts, and come back to the room.</span></div>
      </div>
      <p class="sp-note">Give it the full 14 days. That&rsquo;s what they&rsquo;re for.</p>
    </section>

    <!-- 4. What a Tuesday looks like (Rene, Dec 8, 2026): visitors used the checkout to find out what actually
         happens. Said in words, since sessions are private (no footage). -->
    <section class="sp-how">
      <h2>What a <em>Tuesday</em> looks like</h2>
      <div class="sp-steps">
        <div><b>7pm ET, on Zoom</b><span>About 90 minutes. The link is in the member calendar.</span></div>
        <div><b>Christina opens the room</b><span>Then a faculty member teaches one idea you can use that week.</span></div>
        <div><b>Real questions, live</b><span>Members bring what they&rsquo;re working through. Camera off is fine, and you&rsquo;re welcome to just listen.</span></div>
        <div><b>Missed it?</b><span>The recording is waiting in the member community.</span></div>
        <div><b>Then, on Sunday</b><span>A Sunday Dare by email: one small thing to try with a real human.</span></div>
      </div>
      <p class="sp-label">Between sessions</p>
      <p class="sp-note sp-note-l">Ask the Experts Q&amp;A with our faculty, Integration Sessions to practice what you learned, and private discussions on dating, sex, conflict and anything you&rsquo;re working through.</p>
      <p class="sp-note">Come live when you can, catch the recording when you can&rsquo;t. Camera off is fine, and you&rsquo;re welcome to just listen.</p>
    </section>

    <!-- 5. The offer -->
    <section class="sp-offer" id="offer">
      <h2>Come practice with us.</h2>
      <p>${TRIAL}</p>
      <!-- Price context (Rene, Dec 8, 2026): people weighing this quote couples therapy at $120-150 an hour
           (audience research, Nov 2026). Not a claim that it replaces therapy (see the FAQ below). -->
      <p class="sp-compare">For a sense of scale: one hour of couples therapy often runs $120 to $150. A month here is $99.</p>
      <a class="sp-btn" data-cta="offer" href="${CHECKOUT}">Start my 14 free days &rarr;</a>
      <!-- No-chase line (Rene, Dec 8, 2026): a reply said she didn't want to take the free days "just to tell her
           I can't yet". The trial read as a promise to Christina, not a free look. -->
      <p class="sp-easy">No one will chase you. Come once, just listen, and if it&rsquo;s not your time, cancel on your own in a minute. No explanation needed.</p>
      <details><summary>Will this fix it?</summary><p>Honestly, nothing fixes love from the outside. What WeDeepen gives you is the room, the faculty and the reps. What you do with them is yours, and that&rsquo;s why the first 14 days are free.</p></details>
      <details><summary>Is this therapy?</summary><p>No. It&rsquo;s expert-led coaching and practice in a community. It isn&rsquo;t a replacement for therapy, and plenty of members do both.</p></details>
      <details><summary>Do I have to share?</summary><p>No. Camera off is fine, and you&rsquo;re welcome to just listen. Share when you&rsquo;re ready.</p></details>
      <details><summary>What if I can&rsquo;t make it live?</summary><p>Love Masterminds are recorded, so you can catch them later from anywhere.</p></details>
      <details><summary>How do I cancel?</summary><p>On your own, anytime, from your billing page. We email you before your 14 free days end.</p></details>
      <p class="sp-small">Questions first? A real person answers at <a href="mailto:hello@wedeepen.com">hello@wedeepen.com</a></p>
      <!-- "Not ready yet" path (Rene, Dec 8, 2026): cold ad visitors rarely start a card trial on the first visit, so
           offer the free Four Pillars guide (email only) instead of losing them. It feeds the guide's email follow-ups. -->
      <p class="sp-small sp-notready">Not ready for a trial yet? <a data-cta="not-ready" href="/four-pillars/free-guide/?utm_source=wedeepen&amp;utm_medium=not_ready&amp;utm_campaign=not_ready&amp;utm_content=${p.slug}">Get the free Four Pillars guide first</a>. No card, just your email.</p>
    </section>`;
};

writeFileSync(new URL('../css/start-pages-scoped.css', import.meta.url), scopeCss(readFileSync(new URL('../css/start-pages.css', import.meta.url), 'utf8')));
const BASE = readFileSync(new URL('../membership/b/index.html', import.meta.url), 'utf8');
for (const p of PAGES) {
  const dir = new URL(`../membership/start/${p.slug}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), extended(p, BASE));
  console.log(`membership/start/${p.slug}: built (extended)`);
}
{
  const dir = new URL(`../${PRACTICE.path}`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), extended(PRACTICE, BASE));
  console.log(`${PRACTICE.path}: built (extended, Perel ads)`);
}
