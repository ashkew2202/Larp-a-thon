// Relatives on the family call. Each reply: [text, gain].
export const FAMILY_ROUNDS = [
  { who: 'Mummy', q: 'Beta, khaana khaya? You look thin on video call.', a: [['Haan Mummy, ANC ka paratha, full healthy 😇', 15], ['Thoda sa…', 8], ['Mummy busy hoon, baad mein', 0]] },
  { who: 'Papa', q: 'How are the marks? What is your CGPA now?', a: [['Midsems going well Papa, studying daily in the Library', 15], ['Theek hai, average', 8], ['CGPA is a social construct', 0]] },
  { who: 'Chachi', q: 'Sharma ji ka beta got a Google internship. And you?', a: [['I\u2019m building 11 projects, Chachi, one will blow up 🚀', 15], ['Applying, applying…', 8], ['Good for Sharma ji', 0]] },
  { who: 'Nani', q: 'Thand lag rahi hai Pilani mein? Sweater pehna?', a: [['Haan Nani, BITS wali jacket pehni hai 🧥', 15], ['Thodi si', 8], ['Nani it\u2019s fine 🙄', 0]] },
  { who: 'Mausi', q: 'So when are you coming home? Diwali pe aaoge na?', a: [['Pakka aaunga, ticket book karta hoon', 15], ['Dekhte hain', 8], ['Exams hain, nahi aa paunga', 0]] },
  { who: 'Bua', q: 'Koi girlfriend-shirlfriend toh nahi?', a: [['Bua, sirf padhai aur projects 😅', 15], ['Haha… next question', 8], ['Meera Bhawan ka danger zone hai Bua', 0]] },
];

// Club: blanks in a mail, each with three phrases (best first in data; shuffled in UI).
export const CLUB_MAIL = [
  { slot: 'Greeting', opts: [['Hi team,', 10], ['Yo wassup', 3], ['To whomsoever it may concern', 0]] },
  { slot: 'Ask', opts: [['Please send the fest poster drafts by 8 PM tonight.', 10], ['Do the posters whenever.', 3], ['WHY ARE THE POSTERS NOT DONE', 0]] },
  { slot: 'Why', opts: [['We need sponsor approval tomorrow morning.', 10], ['Because I said so.', 0], ['Trust me bro.', 3]] },
  { slot: 'Sign-off', opts: [['Thanks! Ping me if you\u2019re stuck.', 10], ['Bye.', 3], ['Regards, your overlord', 0]] },
];

// The junior you ask about the work (gender-neutral).
export const JUNIOR_NAMES = ['Aarav', 'Ishaan', 'Riya', 'Sana', 'Kabir', 'Tanvi', 'Arjun', 'Meher'];
export const JUNIOR_REPLIES = {
  done: ['Done! Uploaded to the drive 🙌', 'Haan, completed last night', 'Finished, check the doc'],
  almost: ['Almost done, 80% there', 'Just the final touches left', 'Will finish in an hour pakka'],
  seen: [],
};
