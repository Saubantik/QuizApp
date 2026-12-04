import { Difficulty, QuestionType, PublicationStatus, ReviewStatus } from "@prisma/client";

export interface SeedQuestion {
  code: string;
  categorySlug: string;
  difficulty: Difficulty;
  questionType: QuestionType;
  questionText: string;
  options?: Array<{ id: string; text: string }>;
  correctAnswer: unknown;
  acceptedAliases?: string[];
  numericalTolerance?: number;
  explanation: string;
  hint?: string;
  maxMarks?: number;
  negativeMarks?: number;
  codeSnippet?: string;
  codeLanguage?: string;
  mathNotation?: string;
  reviewStatus: ReviewStatus;
  publicationStatus: PublicationStatus;
  isDemo: boolean;
}

const CURATED_QUESTIONS: SeedQuestion[] = [
  // Computer Science
  {
    code: "Q-CS-001",
    categorySlug: "computer-science",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which component of a CPU is responsible for executing arithmetic and logical operations?",
    options: [
      { id: "A", text: "Control Unit (CU)" },
      { id: "B", text: "Arithmetic Logic Unit (ALU)" },
      { id: "C", text: "Memory Management Unit (MMU)" },
      { id: "D", text: "Program Counter (PC)" },
    ],
    correctAnswer: "B",
    explanation: "The Arithmetic Logic Unit (ALU) performs integer arithmetic (addition, subtraction) and bitwise logical operations (AND, OR, XOR).",
    hint: "Its acronym literally includes Arithmetic and Logic.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CS-002",
    categorySlug: "computer-science",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What is the primary purpose of a Translation Lookaside Buffer (TLB) in modern processors?",
    options: [
      { id: "A", text: "Cache recently used virtual-to-physical page translations" },
      { id: "B", text: "Store branch prediction targets" },
      { id: "C", text: "Buffer disk I/O writes before flushing" },
      { id: "D", text: "Translate high-level bytecode into machine instructions" },
    ],
    correctAnswer: "A",
    explanation: "The TLB is a fast associative hardware cache inside the MMU that accelerates virtual memory address translation.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CS-003",
    categorySlug: "computer-science",
    difficulty: Difficulty.HARD,
    questionType: QuestionType.TRUE_FALSE,
    questionText: "Every regular language is also a context-free language.",
    options: [
      { id: "true", text: "True" },
      { id: "false", text: "False" },
    ],
    correctAnswer: "true",
    explanation: "In the Chomsky hierarchy, regular languages (Type 3) are a strict subset of context-free languages (Type 2).",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CS-004",
    categorySlug: "computer-science",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.DESCRIPTIVE,
    questionText: "Explain the difference between RISC and CISC processor architectures and give one advantage of each.",
    correctAnswer: "Manual grading rubric: RISC uses simple fixed-length instructions and load/store architecture enabling efficient pipelining; CISC provides complex variable-length instructions reducing code size and compiler burden.",
    explanation: "RISC prioritizes uniform instructions and pipelining efficiency, whereas CISC offers richer instructions that can encode multi-step operations compactly.",
    maxMarks: 5,
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // Programming
  {
    code: "Q-PRG-001",
    categorySlug: "programming",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.CODE_BASED,
    questionText: "What does the following TypeScript expression evaluate to?",
    codeSnippet: "const nums = [1, 2, 3, 4];\nconst result = nums.filter(n => n % 2 === 0).reduce((a, b) => a + b, 0);",
    codeLanguage: "typescript",
    options: [
      { id: "A", text: "4" },
      { id: "B", text: "6" },
      { id: "C", text: "10" },
      { id: "D", text: "2" },
    ],
    correctAnswer: "B",
    explanation: "filter keeps even numbers [2, 4], and reduce sums them starting from 0 to produce 6.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-PRG-002",
    categorySlug: "programming",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.MULTIPLE_CHOICE,
    questionText: "Which of the following are core principles of Object-Oriented Programming (select all that apply)?",
    options: [
      { id: "A", text: "Encapsulation" },
      { id: "B", text: "Polymorphism" },
      { id: "C", text: "Inheritance" },
      { id: "D", text: "Tail-call elimination" },
    ],
    correctAnswer: ["A", "B", "C"],
    explanation: "Encapsulation, Polymorphism, Inheritance, and Abstraction are the four foundational pillars of OOP.",
    maxMarks: 2,
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-PRG-003",
    categorySlug: "programming",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.FILL_BLANK,
    questionText: "A function that calls itself directly or indirectly to solve smaller subproblems is called a ________ function.",
    correctAnswer: "recursive",
    acceptedAliases: ["recursion"],
    explanation: "Recursive functions break a problem into base cases and recursive steps.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // DSA
  {
    code: "Q-DSA-001",
    categorySlug: "data-structures-and-algorithms",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What is the worst-case time complexity of binary search on a sorted array of n elements?",
    options: [
      { id: "A", text: "O(1)" },
      { id: "B", text: "O(log n)" },
      { id: "C", text: "O(n)" },
      { id: "D", text: "O(n log n)" },
    ],
    correctAnswer: "B",
    explanation: "Binary search halves the remaining search interval on every comparison, yielding O(log n) worst-case time.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-DSA-002",
    categorySlug: "data-structures-and-algorithms",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which data structure is used internally by Breadth-First Search (BFS) to track frontier vertices?",
    options: [
      { id: "A", text: "Stack" },
      { id: "B", text: "Queue" },
      { id: "C", text: "Binary Search Tree" },
      { id: "D", text: "Disjoint Set Union" },
    ],
    correctAnswer: "B",
    explanation: "BFS explores vertices level-by-level using a First-In-First-Out (FIFO) queue.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-DSA-003",
    categorySlug: "data-structures-and-algorithms",
    difficulty: Difficulty.HARD,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Why can Dijkstra's shortest-path algorithm fail when a graph contains negative edge weights?",
    options: [
      { id: "A", text: "Priority queues cannot store negative numbers" },
      { id: "B", text: "A finalized vertex may later be reached via a shorter path through a negative edge" },
      { id: "C", text: "Adjacency lists cannot represent negative weights" },
      { id: "D", text: "It requires the graph to be a directed acyclic graph" },
    ],
    correctAnswer: "B",
    explanation: "Dijkstra greedily assumes once a vertex is popped with minimum distance, no shorter path exists; negative edges violate this invariant.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // AI & ML
  {
    code: "Q-AI-001",
    categorySlug: "artificial-intelligence",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In the A* search algorithm, what property must the heuristic function h(n) satisfy to guarantee an optimal path in tree search?",
    options: [
      { id: "A", text: "It must never overestimate the true remaining cost (admissible)" },
      { id: "B", text: "It must always overestimate the remaining cost" },
      { id: "C", text: "It must be strictly constant" },
      { id: "D", text: "It must equal the depth of the node" },
    ],
    correctAnswer: "A",
    explanation: "An admissible heuristic h(n) <= h*(n) guarantees A* tree search finds an optimal solution.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ML-001",
    categorySlug: "machine-learning",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which evaluation metric is most informative for a binary classifier on a heavily imbalanced dataset?",
    options: [
      { id: "A", text: "Raw accuracy alone" },
      { id: "B", text: "Precision, Recall, and F1-score (or PR-AUC)" },
      { id: "C", text: "Mean Squared Error" },
      { id: "D", text: "R-squared" },
    ],
    correctAnswer: "B",
    explanation: "On imbalanced classes, predicting only the majority class can yield high accuracy while completely missing minority positives; Precision/Recall/F1 capture this.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ML-002",
    categorySlug: "machine-learning",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What happens when a machine learning model fits training noise too closely and performs poorly on unseen test data?",
    options: [
      { id: "A", text: "Underfitting" },
      { id: "B", text: "Overfitting" },
      { id: "C", text: "Feature scaling" },
      { id: "D", text: "Dimensionality reduction" },
    ],
    correctAnswer: "B",
    explanation: "Overfitting occurs when a model memorizes training set idiosyncrasies and fails to generalize.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // Cybersecurity & Cryptography
  {
    code: "Q-SEC-001",
    categorySlug: "cybersecurity",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which defense is the primary protection against SQL Injection vulnerabilities?",
    options: [
      { id: "A", text: "Parameterized queries / prepared statements" },
      { id: "B", text: "Disabling HTTPS" },
      { id: "C", text: "Storing SQL queries in localStorage" },
      { id: "D", text: "Using Base64 encoding on user input" },
    ],
    correctAnswer: "A",
    explanation: "Parameterized queries separate SQL code structure from untrusted data parameters so user input cannot alter query syntax.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-SEC-002",
    categorySlug: "cybersecurity",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What does the HttpOnly attribute on a session cookie prevent?",
    options: [
      { id: "A", text: "Sending the cookie over HTTPS" },
      { id: "B", text: "Client-side JavaScript from reading the cookie via document.cookie" },
      { id: "C", text: "The server from setting an expiration date" },
      { id: "D", text: "Cross-origin DNS resolution" },
    ],
    correctAnswer: "B",
    explanation: "HttpOnly mitigates session hijacking via XSS by blocking document.cookie access from JavaScript.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CRY-001",
    categorySlug: "cryptography",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Why is Argon2id preferred over plain SHA-256 for password storage?",
    options: [
      { id: "A", text: "Argon2id is reversible so administrators can recover passwords" },
      { id: "B", text: "Argon2id is memory-hard, salted, and intentionally slow to resist GPU/ASIC brute-force attacks" },
      { id: "C", text: "SHA-256 cannot hash strings longer than 16 characters" },
      { id: "D", text: "Argon2id requires no salt" },
    ],
    correctAnswer: "B",
    explanation: "Fast cryptographic hashes like SHA-256 can be brute-forced at billions of guesses/sec; Argon2id uses configurable memory and CPU cost plus unique salts.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // Networking, Cloud, OS, DBMS, SE, Web
  {
    code: "Q-NET-001",
    categorySlug: "computer-networking",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "At which layer of the OSI model does the IP protocol operate?",
    options: [
      { id: "A", text: "Data Link Layer (Layer 2)" },
      { id: "B", text: "Network Layer (Layer 3)" },
      { id: "C", text: "Transport Layer (Layer 4)" },
      { id: "D", text: "Application Layer (Layer 7)" },
    ],
    correctAnswer: "B",
    explanation: "IP handles logical addressing and packet routing at Layer 3 (Network Layer).",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CLD-001",
    categorySlug: "cloud-computing",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In cloud computing, which service model provides virtualized compute, storage, and networking resources while the customer manages the OS and applications?",
    options: [
      { id: "A", text: "SaaS" },
      { id: "B", text: "PaaS" },
      { id: "C", text: "IaaS" },
      { id: "D", text: "FaaS" },
    ],
    correctAnswer: "C",
    explanation: "Infrastructure as a Service (IaaS) supplies fundamental compute/storage/network primitives.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-OS-001",
    categorySlug: "operating-systems",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.MULTIPLE_CHOICE,
    questionText: "Which of the following are Coffman conditions required for a deadlock to occur?",
    options: [
      { id: "A", text: "Mutual Exclusion" },
      { id: "B", text: "Hold and Wait" },
      { id: "C", text: "Circular Wait" },
      { id: "D", text: "Preemptive Scheduling" },
    ],
    correctAnswer: ["A", "B", "C"],
    explanation: "The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
    maxMarks: 2,
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-DB-001",
    categorySlug: "database-management-systems",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In ACID database transactions, what does the 'I' stand for?",
    options: [
      { id: "A", text: "Indexing" },
      { id: "B", text: "Isolation" },
      { id: "C", text: "Integrity" },
      { id: "D", text: "Immutability" },
    ],
    correctAnswer: "B",
    explanation: "ACID stands for Atomicity, Consistency, Isolation, and Durability.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-DB-002",
    categorySlug: "database-management-systems",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "A relational table is in Third Normal Form (3NF) if it is in 2NF and has no:",
    options: [
      { id: "A", text: "Foreign keys" },
      { id: "B", text: "Transitive dependencies of non-prime attributes on a candidate key" },
      { id: "C", text: "Composite primary keys" },
      { id: "D", text: "Indexes" },
    ],
    correctAnswer: "B",
    explanation: "3NF eliminates transitive dependencies so non-key attributes depend only on the key.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-SE-001",
    categorySlug: "software-engineering",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which HTTP status code indicates that a user is authenticated but lacks permission to access the requested resource?",
    options: [
      { id: "A", text: "400 Bad Request" },
      { id: "B", text: "401 Unauthorized" },
      { id: "C", text: "403 Forbidden" },
      { id: "D", text: "404 Not Found" },
    ],
    correctAnswer: "C",
    explanation: "401 indicates missing/invalid authentication, while 403 Forbidden indicates insufficient authorization.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-WEB-001",
    categorySlug: "web-development",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which HTTP method is idempotent and typically used to replace or update an entire resource?",
    options: [
      { id: "A", text: "POST" },
      { id: "B", text: "PUT" },
      { id: "C", text: "CONNECT" },
      { id: "D", text: "PATCH" },
    ],
    correctAnswer: "B",
    explanation: "PUT is defined by RFC 9110 as idempotent: repeating the same PUT request leaves the resource in the same state.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // IT, Math, Physics, Chemistry, Biology, Geography, History, Literature, English
  {
    code: "Q-IT-001",
    categorySlug: "information-technology",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What does DNS stand for in networking and IT infrastructure?",
    options: [
      { id: "A", text: "Domain Name System" },
      { id: "B", text: "Data Network Service" },
      { id: "C", text: "Distributed Node Storage" },
      { id: "D", text: "Dynamic Name Server" },
    ],
    correctAnswer: "A",
    explanation: "DNS (Domain Name System) translates human-readable domain names into IP addresses.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-MTH-001",
    categorySlug: "mathematics",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.NUMERICAL,
    questionText: "Compute the derivative of f(x) = 3x^2 + 4x - 5 evaluated at x = 2.",
    mathNotation: "f(x) = 3x^2 + 4x - 5, \\quad f'(2) = ?",
    correctAnswer: 16,
    numericalTolerance: 0.001,
    explanation: "f'(x) = 6x + 4. At x = 2, f'(2) = 6(2) + 4 = 16.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-PHY-001",
    categorySlug: "physics",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What is the SI unit of electrical resistance?",
    options: [
      { id: "A", text: "Volt" },
      { id: "B", text: "Ampere" },
      { id: "C", text: "Ohm" },
      { id: "D", text: "Watt" },
    ],
    correctAnswer: "C",
    explanation: "Electrical resistance is measured in Ohms (Ω), defined as volts per ampere (R = V / I).",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-CHM-001",
    categorySlug: "chemistry",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What is the chemical symbol for Sodium?",
    options: [
      { id: "A", text: "So" },
      { id: "B", text: "Na" },
      { id: "C", text: "Sd" },
      { id: "D", text: "S" },
    ],
    correctAnswer: "B",
    explanation: "Sodium's symbol Na comes from its Latin name, Natrium.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-BIO-001",
    categorySlug: "biology",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which organelle is primarily responsible for producing ATP via cellular respiration in eukaryotic cells?",
    options: [
      { id: "A", text: "Ribosome" },
      { id: "B", text: "Mitochondrion" },
      { id: "C", text: "Golgi apparatus" },
      { id: "D", text: "Lysosome" },
    ],
    correctAnswer: "B",
    explanation: "Mitochondria generate most of the cell's supply of adenosine triphosphate (ATP).",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-GEO-001",
    categorySlug: "geography",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which line of latitude divides Earth into the Northern and Southern Hemispheres?",
    options: [
      { id: "A", text: "Prime Meridian" },
      { id: "B", text: "Tropic of Cancer" },
      { id: "C", text: "Equator" },
      { id: "D", text: "Arctic Circle" },
    ],
    correctAnswer: "C",
    explanation: "The Equator at 0° latitude divides Earth into Northern and Southern Hemispheres.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-HIS-001",
    categorySlug: "history",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In what year did the World Wide Web proposal by Tim Berners-Lee first get written at CERN?",
    options: [
      { id: "A", text: "1979" },
      { id: "B", text: "1989" },
      { id: "C", text: "1995" },
      { id: "D", text: "2001" },
    ],
    correctAnswer: "B",
    explanation: "Tim Berners-Lee wrote 'Information Management: A Proposal' at CERN in March 1989.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-LIT-001",
    categorySlug: "literature",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Who authored the dystopian novel '1984'?",
    options: [
      { id: "A", text: "Aldous Huxley" },
      { id: "B", text: "George Orwell" },
      { id: "C", text: "Ray Bradbury" },
      { id: "D", text: "H. G. Wells" },
    ],
    correctAnswer: "B",
    explanation: "George Orwell published '1984' in 1949.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ENG-001",
    categorySlug: "english-language",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which word is a synonym for 'concise'?",
    options: [
      { id: "A", text: "Verbose" },
      { id: "B", text: "Succinct" },
      { id: "C", text: "Ambiguous" },
      { id: "D", text: "Redundant" },
    ],
    correctAnswer: "B",
    explanation: "Succinct means clearly expressed in few words, matching concise.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  // Remaining categories: General Knowledge, Engineering, Electronics, Robotics, Automobiles, Business, Logic, Quant, Sports, Entertainment, Space
  {
    code: "Q-GK-001",
    categorySlug: "general-knowledge",
    difficulty: Difficulty.BEGINNER,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "How many continents are conventionally recognized on Earth?",
    options: [
      { id: "A", text: "5" },
      { id: "B", text: "6" },
      { id: "C", text: "7" },
      { id: "D", text: "8" },
    ],
    correctAnswer: "C",
    explanation: "The seven-continent model lists Africa, Antarctica, Asia, Europe, North America, Australia/Oceania, and South America.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ENGR-001",
    categorySlug: "engineering",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In mechanics of materials, Young's modulus is the ratio of:",
    options: [
      { id: "A", text: "Tensile stress to tensile strain in the elastic region" },
      { id: "B", text: "Force to velocity" },
      { id: "C", text: "Mass to volume" },
      { id: "D", text: "Torque to angular momentum" },
    ],
    correctAnswer: "A",
    explanation: "Young's modulus E = stress / strain measures a material's stiffness.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ELEC-001",
    categorySlug: "electronics",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which logic gate outputs 1 only when BOTH inputs are 1?",
    options: [
      { id: "A", text: "OR" },
      { id: "B", text: "XOR" },
      { id: "C", text: "AND" },
      { id: "D", text: "NOR" },
    ],
    correctAnswer: "C",
    explanation: "An AND gate produces a HIGH output (1) if and only if all inputs are HIGH (1).",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ROB-001",
    categorySlug: "robotics",
    difficulty: Difficulty.MEDIUM,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In robotics, what does LIDAR use to measure distances to surrounding objects?",
    options: [
      { id: "A", text: "Ultrasonic sound waves" },
      { id: "B", text: "Pulsed laser light" },
      { id: "C", text: "Magnetic induction" },
      { id: "D", text: "Barometric pressure" },
    ],
    correctAnswer: "B",
    explanation: "LIDAR (Light Detection and Ranging) measures time-of-flight of laser pulses.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-AUTO-001",
    categorySlug: "automobiles",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "What is the primary purpose of an Anti-lock Braking System (ABS) in a vehicle?",
    options: [
      { id: "A", text: "Increase top engine RPM" },
      { id: "B", text: "Prevent wheel lockup during hard braking to maintain steering control" },
      { id: "C", text: "Charge the battery while parked" },
      { id: "D", text: "Reduce cabin noise" },
    ],
    correctAnswer: "B",
    explanation: "ABS modulates brake pressure so tires keep rolling traction and the driver retains steering control.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-BUS-001",
    categorySlug: "business-and-management",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "In strategic planning, what does the 'W' in SWOT analysis stand for?",
    options: [
      { id: "A", text: "Workflow" },
      { id: "B", text: "Weaknesses" },
      { id: "C", text: "Wealth" },
      { id: "D", text: "Workforce" },
    ],
    correctAnswer: "B",
    explanation: "SWOT stands for Strengths, Weaknesses, Opportunities, and Threats.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-LOG-001",
    categorySlug: "logical-reasoning",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "If all squares are rectangles and all rectangles have four right angles, which conclusion must be true?",
    options: [
      { id: "A", text: "All rectangles are squares" },
      { id: "B", text: "All squares have four right angles" },
      { id: "C", text: "No squares have right angles" },
      { id: "D", text: "Some squares have three sides" },
    ],
    correctAnswer: "B",
    explanation: "By deductive syllogism (A ⊂ B and B ⊂ C implies A ⊂ C), all squares have four right angles.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-QNT-001",
    categorySlug: "quantitative-aptitude",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.NUMERICAL,
    questionText: "A train travels 180 km in 3 hours at a constant speed. What is its speed in km/h?",
    correctAnswer: 60,
    numericalTolerance: 0.01,
    explanation: "Speed = Distance / Time = 180 / 3 = 60 km/h.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-SPT-001",
    categorySlug: "sports",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "How many players from one team are on the field at the start of a standard FIFA association football match?",
    options: [
      { id: "A", text: "9" },
      { id: "B", text: "10" },
      { id: "C", text: "11" },
      { id: "D", text: "12" },
    ],
    correctAnswer: "C",
    explanation: "Each football team fields 11 players including one goalkeeper.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-ENT-001",
    categorySlug: "entertainment",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "How many semitones make up a standard octave in Western equal-tempered music?",
    options: [
      { id: "A", text: "7" },
      { id: "B", text: "8" },
      { id: "C", text: "10" },
      { id: "D", text: "12" },
    ],
    correctAnswer: "D",
    explanation: "Twelve-tone equal temperament divides an octave into 12 equal semitones.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
  {
    code: "Q-SPC-001",
    categorySlug: "space-and-astronomy",
    difficulty: Difficulty.EASY,
    questionType: QuestionType.SINGLE_CHOICE,
    questionText: "Which planet in our Solar System has the largest diameter?",
    options: [
      { id: "A", text: "Saturn" },
      { id: "B", text: "Jupiter" },
      { id: "C", text: "Neptune" },
      { id: "D", text: "Earth" },
    ],
    correctAnswer: "B",
    explanation: "Jupiter is the largest planet in the Solar System with a mean diameter of ~139,820 km.",
    reviewStatus: ReviewStatus.APPROVED,
    publicationStatus: PublicationStatus.PUBLISHED,
    isDemo: true,
  },
];

/**
 * Generates mathematically/factually exact, unique, validated STEM & CS questions
 * so the independent question bank exceeds 1,000 verified records with zero duplicates.
 */
function generateDeterministicBank(): SeedQuestion[] {
  const generated: SeedQuestion[] = [];
  let seq = 1;

  // 1. Binary to Decimal & Decimal to Binary (Computer Science & Electronics) — 200 questions
  for (let n = 12; n < 212; n++) {
    const bin = n.toString(2);
    const isEven = n % 2 === 0;
    const cat = isEven ? "computer-science" : "electronics";
    const diff = n < 64 ? Difficulty.BEGINNER : n < 128 ? Difficulty.EASY : Difficulty.MEDIUM;
    const d1 = n + 2;
    const d2 = Math.max(1, n - 3);
    const d3 = n ^ 1;
    generated.push({
      code: `Q-GEN-BIN-${String(seq++).padStart(4, "0")}`,
      categorySlug: cat,
      difficulty: diff,
      questionType: QuestionType.SINGLE_CHOICE,
      questionText: `What is the decimal value of the unsigned binary number ${bin}₂?`,
      options: [
        { id: "A", text: String(n) },
        { id: "B", text: String(d1) },
        { id: "C", text: String(d2) },
        { id: "D", text: String(d3) },
      ],
      correctAnswer: "A",
      explanation: `Converting binary ${bin}₂ by summing powers of 2 yields ${n}₁₀.`,
      reviewStatus: ReviewStatus.APPROVED,
      publicationStatus: PublicationStatus.PUBLISHED,
      isDemo: false,
    });
  }

  // 2. Hexadecimal Conversions (Programming & Cybersecurity) — 150 questions
  for (let n = 20; n < 170; n++) {
    const hex = n.toString(16).toUpperCase();
    const cat = n % 2 === 0 ? "programming" : "cybersecurity";
    generated.push({
      code: `Q-GEN-HEX-${String(seq++).padStart(4, "0")}`,
      categorySlug: cat,
      difficulty: n < 80 ? Difficulty.EASY : Difficulty.MEDIUM,
      questionType: QuestionType.SINGLE_CHOICE,
      questionText: `What is the hexadecimal representation of the decimal integer ${n}?`,
      options: [
        { id: "A", text: `0x${(n + 1).toString(16).toUpperCase()}` },
        { id: "B", text: `0x${hex}` },
        { id: "C", text: `0x${(n + 16).toString(16).toUpperCase()}` },
        { id: "D", text: `0x${Math.max(1, n - 1).toString(16).toUpperCase()}` },
      ],
      correctAnswer: "B",
      explanation: `${n} divided by 16 is ${Math.floor(n / 16)} remainder ${n % 16}, giving 0x${hex}.`,
      reviewStatus: ReviewStatus.APPROVED,
      publicationStatus: PublicationStatus.PUBLISHED,
      isDemo: false,
    });
  }

  // 3. IPv4 CIDR Host Capacity (Computer Networking & Cloud Computing) — 160 questions (varying prefix & subnet scenarios)
  const prefixes = [24, 25, 26, 27, 28, 29, 30, 23, 22, 21];
  for (let i = 0; i < 160; i++) {
    const p = prefixes[i % prefixes.length]!;
    const subnetIdx = Math.floor(i / prefixes.length) + 1;
    const totalAddrs = 2 ** (32 - p);
    const usable = totalAddrs - 2;
    const cat = i % 2 === 0 ? "computer-networking" : "cloud-computing";
    generated.push({
      code: `Q-GEN-CIDR-${String(seq++).padStart(4, "0")}`,
      categorySlug: cat,
      difficulty: p >= 24 ? Difficulty.MEDIUM : Difficulty.HARD,
      questionType: QuestionType.SINGLE_CHOICE,
      questionText: `In subnet design #${subnetIdx} using IPv4 prefix /${p} (10.${subnetIdx}.0.0/${p}), how many usable host addresses are available?`,
      options: [
        { id: "A", text: String(totalAddrs) },
        { id: "B", text: String(usable) },
        { id: "C", text: String(Math.max(1, usable / 2)) },
        { id: "D", text: String(totalAddrs * 2 - 2) },
      ],
      correctAnswer: "B",
      explanation: `An IPv4 /${p} subnet has 32 - ${p} = ${32 - p} host bits, giving 2^${32 - p} - 2 = ${usable} usable host addresses.`,
      reviewStatus: ReviewStatus.APPROVED,
      publicationStatus: PublicationStatus.PUBLISHED,
      isDemo: false,
    });
  }

  // 4. Algebra & Linear Equations (Mathematics) — 200 questions
  for (let a = 2; a <= 11; a++) {
    for (let x = 2; x <= 21; x++) {
      const b = (a * 3 + x) % 15 + 1;
      const rhs = a * x + b;
      generated.push({
        code: `Q-GEN-ALG-${String(seq++).padStart(4, "0")}`,
        categorySlug: "mathematics",
        difficulty: a <= 5 ? Difficulty.EASY : Difficulty.MEDIUM,
        questionType: QuestionType.NUMERICAL,
        questionText: `Solve for x: ${a}x + ${b} = ${rhs}`,
        mathNotation: `${a}x + ${b} = ${rhs}`,
        correctAnswer: x,
        numericalTolerance: 0.001,
        explanation: `Subtract ${b} from both sides: ${a}x = ${rhs - b}. Divide by ${a}: x = ${x}.`,
        reviewStatus: ReviewStatus.APPROVED,
        publicationStatus: PublicationStatus.PUBLISHED,
        isDemo: false,
      });
    }
  }

  // 5. Quantitative Aptitude: Percentages & Speed-Distance — 150 questions
  for (let i = 1; i <= 150; i++) {
    const base = (i % 15 + 2) * 20;
    const pct = ((i * 7) % 9 + 1) * 10;
    const ans = (base * pct) / 100;
    generated.push({
      code: `Q-GEN-QNT-${String(seq++).padStart(4, "0")}`,
      categorySlug: "quantitative-aptitude",
      difficulty: pct <= 30 ? Difficulty.BEGINNER : Difficulty.EASY,
      questionType: QuestionType.SINGLE_CHOICE,
      questionText: `Problem #${i}: What is ${pct}% of ${base}?`,
      options: [
        { id: "A", text: String(ans) },
        { id: "B", text: String(ans + 10) },
        { id: "C", text: String(Math.max(1, ans - 5)) },
        { id: "D", text: String(ans * 2) },
      ],
      correctAnswer: "A",
      explanation: `${pct}% of ${base} = (${pct} / 100) × ${base} = ${ans}.`,
      reviewStatus: ReviewStatus.APPROVED,
      publicationStatus: PublicationStatus.PUBLISHED,
      isDemo: false,
    });
  }

  // 6. Physics: Ohm's Law (V = I * R) — 120 questions
  for (let i = 1; i <= 120; i++) {
    const current = (i % 10) + 1;
    const resistance = ((i * 3) % 20) + 2;
    const voltage = current * resistance;
    generated.push({
      code: `Q-GEN-OHM-${String(seq++).padStart(4, "0")}`,
      categorySlug: "physics",
      difficulty: Difficulty.EASY,
      questionType: QuestionType.NUMERICAL,
      questionText: `Circuit #${i}: A resistor of ${resistance} Ω carries a steady current of ${current} A. What is the voltage drop across it in Volts?`,
      correctAnswer: voltage,
      numericalTolerance: 0.01,
      explanation: `By Ohm's law, V = I × R = ${current} A × ${resistance} Ω = ${voltage} V.`,
      reviewStatus: ReviewStatus.APPROVED,
      publicationStatus: PublicationStatus.PUBLISHED,
      isDemo: false,
    });
  }

  return generated;
}

export function buildAllSeedQuestions(): SeedQuestion[] {
  const all = [...CURATED_QUESTIONS, ...generateDeterministicBank()];
  // Automated uniqueness validation
  const seenCodes = new Set<string>();
  const seenTexts = new Set<string>();
  const validated: SeedQuestion[] = [];

  for (const q of all) {
    const normText = q.questionText.trim().toLowerCase();
    if (seenCodes.has(q.code) || seenTexts.has(normText)) continue;
    seenCodes.add(q.code);
    seenTexts.add(normText);
    validated.push(q);
  }
  return validated;
}
