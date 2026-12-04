export interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  { name: "General Knowledge", slug: "general-knowledge", description: "World facts, civics, current concepts, and everyday knowledge.", icon: "Globe", displayOrder: 1 },
  { name: "Computer Science", slug: "computer-science", description: "Foundations of computation, architecture, compilers, and theory.", icon: "Cpu", displayOrder: 2 },
  { name: "Information Technology", slug: "information-technology", description: "Enterprise IT systems, administration, and digital infrastructure.", icon: "Server", displayOrder: 3 },
  { name: "Programming", slug: "programming", description: "Core programming paradigms, syntax, debugging, and best practices.", icon: "Code", displayOrder: 4 },
  { name: "Data Structures and Algorithms", slug: "data-structures-and-algorithms", description: "Trees, graphs, sorting, dynamic programming, and complexity.", icon: "GitBranch", displayOrder: 5 },
  { name: "Artificial Intelligence", slug: "artificial-intelligence", description: "Search heuristics, knowledge representation, reasoning, and agents.", icon: "Brain", displayOrder: 6 },
  { name: "Machine Learning", slug: "machine-learning", description: "Supervised, unsupervised learning, evaluation metrics, and neural networks.", icon: "Sparkles", displayOrder: 7 },
  { name: "Cybersecurity", slug: "cybersecurity", description: "Application security, threat modeling, network defense, and OWASP.", icon: "Shield", displayOrder: 8 },
  { name: "Cryptography", slug: "cryptography", description: "Symmetric/asymmetric encryption, hashing, PKI, and digital signatures.", icon: "Lock", displayOrder: 9 },
  { name: "Computer Networking", slug: "computer-networking", description: "OSI model, TCP/IP, routing, DNS, HTTP, and subnetting.", icon: "Network", displayOrder: 10 },
  { name: "Cloud Computing", slug: "cloud-computing", description: "Virtualization, containers, distributed services, and cloud models.", icon: "Cloud", displayOrder: 11 },
  { name: "Operating Systems", slug: "operating-systems", description: "Processes, threads, scheduling, virtual memory, and file systems.", icon: "Terminal", displayOrder: 12 },
  { name: "Database Management Systems", slug: "database-management-systems", description: "Relational modeling, SQL, ACID transactions, indexing, and normalization.", icon: "Database", displayOrder: 13 },
  { name: "Software Engineering", slug: "software-engineering", description: "SDLC, architecture, testing methodologies, and design patterns.", icon: "Layers", displayOrder: 14 },
  { name: "Web Development", slug: "web-development", description: "HTML, CSS, JavaScript, TypeScript, REST APIs, and modern frameworks.", icon: "Layout", displayOrder: 15 },
  { name: "Mathematics", slug: "mathematics", description: "Algebra, calculus, discrete math, linear algebra, and probability.", icon: "Calculator", displayOrder: 16 },
  { name: "Physics", slug: "physics", description: "Mechanics, electromagnetism, thermodynamics, optics, and modern physics.", icon: "Atom", displayOrder: 17 },
  { name: "Chemistry", slug: "chemistry", description: "Atomic structure, periodic trends, bonding, stoichiometry, and reactions.", icon: "FlaskConical", displayOrder: 18 },
  { name: "Biology", slug: "biology", description: "Cell biology, genetics, physiology, ecology, and evolution.", icon: "Dna", displayOrder: 19 },
  { name: "Geography", slug: "geography", description: "Physical geography, cartography, climates, and world regions.", icon: "Map", displayOrder: 20 },
  { name: "History", slug: "history", description: "Ancient civilizations, modern history, and global milestones.", icon: "Landmark", displayOrder: 21 },
  { name: "Literature", slug: "literature", description: "World literature, literary movements, authors, and analysis.", icon: "BookOpen", displayOrder: 22 },
  { name: "English Language", slug: "english-language", description: "Grammar, vocabulary, comprehension, and writing precision.", icon: "Languages", displayOrder: 23 },
  { name: "Engineering", slug: "engineering", description: "Core engineering principles, statics, materials, and systems design.", icon: "Wrench", displayOrder: 24 },
  { name: "Electronics", slug: "electronics", description: "Digital logic, circuits, semiconductors, and microcontrollers.", icon: "CircuitBoard", displayOrder: 25 },
  { name: "Robotics", slug: "robotics", description: "Kinematics, sensors, actuators, control systems, and autonomy.", icon: "Bot", displayOrder: 26 },
  { name: "Automobiles", slug: "automobiles", description: "Automotive engineering, powertrains, EVs, and vehicle safety.", icon: "Car", displayOrder: 27 },
  { name: "Business and Management", slug: "business-and-management", description: "Strategy, operations, finance fundamentals, and project management.", icon: "Briefcase", displayOrder: 28 },
  { name: "Logical Reasoning", slug: "logical-reasoning", description: "Deductive reasoning, patterns, syllogisms, and analytical puzzles.", icon: "Puzzle", displayOrder: 29 },
  { name: "Quantitative Aptitude", slug: "quantitative-aptitude", description: "Percentages, ratios, speed-time-distance, and numerical reasoning.", icon: "Sigma", displayOrder: 30 },
  { name: "Sports", slug: "sports", description: "International sports rules, tournaments, and athletic history.", icon: "Trophy", displayOrder: 31 },
  { name: "Entertainment", slug: "entertainment", description: "Cinema, music theory, media arts, and cultural history.", icon: "Film", displayOrder: 32 },
  { name: "Space and Astronomy", slug: "space-and-astronomy", description: "Solar system, astrophysics, orbital mechanics, and space exploration.", icon: "Orbit", displayOrder: 33 },
];
