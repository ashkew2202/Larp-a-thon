// Quiz topics for the Library. Each has three canned explanations (used when
// the AI is unreachable) at the quality a vague / okay / great prompt earns.
// The vague one leaves out what two of the three questions need.
export const TOPICS = [
  {
    id: 'thermo', name: 'Thermodynamics: the first law', keyword: 'first law', course: 'Thermo quiz',
    tiers: {
      vague: 'Thermodynamics is about heat and energy. The first law is an important rule about energy in systems.',
      okay: 'The first law says energy is conserved: the change in internal energy of a system equals heat added to it minus work done by it, ΔU = Q − W.',
      great: 'First law = energy conservation for a system: ΔU = Q − W. Q is heat added TO the system, W is work done BY the system. Example: gas in a piston gets 100 J of heat and pushes the piston doing 40 J of work, so ΔU = 60 J. Key points: energy is never created or destroyed, only moved as heat or work; for a full cycle ΔU = 0, so net Q = net W.',
    },
    questions: [
      { q: 'Which equation is the first law (Q = heat in, W = work by system)?', options: ['ΔU = Q + W', 'ΔU = Q − W', 'Q = W', 'ΔU = 0 always'], answer: 1 },
      { q: 'A gas gets 100 J of heat and does 40 J of work. ΔU = ?', options: ['140 J', '40 J', '60 J', '−60 J'], answer: 2 },
      { q: 'Over one complete cycle, the change in internal energy is…', options: ['Zero', 'Equal to Q', 'Always positive', 'Equal to −W'], answer: 0 },
    ],
  },
  {
    id: 'dsa', name: 'Data Structures: stacks and queues', keyword: 'stack', course: 'DSA quiz',
    tiers: {
      vague: 'Stacks and queues are data structures used to store items in programs.',
      okay: 'A stack is LIFO: the last item pushed is the first popped. A queue is FIFO: the first item added is the first removed.',
      great: 'Stack = LIFO (last in, first out): push and pop at the top, like a pile of plates. Queue = FIFO (first in, first out): enqueue at the back, dequeue from the front, like the ANC line. Example: push 1, 2, 3 then pop gives 3; enqueue 1, 2, 3 then dequeue gives 1. Key points: both are O(1) per operation; stacks power undo and recursion (the call stack), queues power BFS and task scheduling.',
    },
    questions: [
      { q: 'A stack follows which order?', options: ['FIFO', 'LIFO', 'Sorted', 'Random'], answer: 1 },
      { q: 'Enqueue 1, 2, 3 then dequeue once. You get…', options: ['3', '2', '1', 'Nothing'], answer: 2 },
      { q: 'Which uses a stack?', options: ['BFS', 'The function call stack', 'A printer queue', 'Round-robin scheduling'], answer: 1 },
    ],
  },
  {
    id: 'prob', name: 'Probability: Bayes\u2019 theorem', keyword: 'bayes', course: 'Prob quiz',
    tiers: {
      vague: 'Bayes\u2019 theorem is a formula in probability about conditional probabilities.',
      okay: 'Bayes\u2019 theorem flips a conditional: P(A|B) = P(B|A)·P(A) / P(B). P(A) is the prior, P(A|B) the posterior.',
      great: 'Bayes\u2019 theorem updates a belief with evidence: P(A|B) = P(B|A)·P(A) / P(B). P(A) is the prior (belief before evidence), P(B|A) the likelihood, P(A|B) the posterior (belief after). Example: a rare disease (1%) and a 90%-accurate test: a positive test still means only about 8% chance of disease, because the prior is so small. Key point: never ignore the base rate.',
    },
    questions: [
      { q: 'Bayes\u2019 theorem: P(A|B) = ?', options: ['P(A)·P(B)', 'P(B|A)·P(A) / P(B)', 'P(A) / P(B)', 'P(B|A) − P(A)'], answer: 1 },
      { q: 'In Bayes, P(A) before seeing evidence is called the…', options: ['Posterior', 'Likelihood', 'Prior', 'Evidence'], answer: 2 },
      { q: 'Rare disease (1%), 90%-accurate test, you test positive. Chance you have it is about…', options: ['90%', '50%', '8%', '1%'], answer: 2 },
    ],
  },
];
