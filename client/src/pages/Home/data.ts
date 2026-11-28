/**
 * Static homepage content that is not (yet) a CMS section. Credentials
 * defaults are the fallback for the `credentials` CMS section.
 */

export interface ExperienceItem {
  title: string;
  company: string;
  responsibilities: string[];
}

// Dates intentionally omitted to keep the timeline free of sensitive details.
export const experiences: ExperienceItem[] = [
  {
    title: "Web Designer and Developer",
    company: "Reed Elsevier Shared Services Philippines (LexisNexis)",
    responsibilities: [
      "Website development & management using TeamSite",
      "Built custom web apps for internal team tools using JavaScript frameworks",
      "Integrated Salesforce and various APIs for marketing automation",
      "Analyzed website performance via Google Analytics",
      "Built automated marketing workflows using Zapier",
    ],
  },
  {
    title: "Full Stack Web Developer",
    company: "Razza Consulting Group, Inc.",
    responsibilities: [
      "Planned and developed software and web applications",
      "Maintained company websites and digital products, including server infrastructure",
      "Developed front-end and back-end systems in Laravel, WordPress and Moodle",
      "Managed cloud infrastructure across multiple providers (AWS, GoDaddy, etc.)",
    ],
  },
  {
    title: "Web Developer Consultant",
    company: "Good Shepherd Professional Training Services",
    responsibilities: [
      "Conducted quarterly stress tests for eLMS review programs",
      "Implemented and maintained technical requirements of web systems",
      "Managed server infrastructure, HTML markup, URL structure, and databases",
      "Assisted IT staff in maintaining the landing page and LMS platform",
    ],
  },
  {
    title: "Web Developer / Administrator",
    company: "Philippine Normal University",
    responsibilities: [
      "Built and supported infrastructure for efficient content management",
      "Collaborated with PNU-LMS clients to ensure regular content updates",
      "Gathered stakeholder feedback to improve web services",
      "Documented core processes and maintained established standards",
    ],
  },
  {
    title: "MIS / IT Specialist",
    company: "STI College — San Jose Del Monte",
    responsibilities: [
      "Maintained performance of computers in laboratories and offices",
      "Managed network infrastructure throughout the building",
      "Provided technical support and troubleshooting",
      "Created and implemented a Clearance Management System",
    ],
  },
  {
    title: "Programmer",
    company: "FDCADCAM.com Software Services",
    responsibilities: [
      "Programmed CAD projects for a software house specialising in CAD/CAM",
      "Wrote software in the FreeBASIC language",
      "Built tools for designing and generating gears",
      "Worked on cutting-edge CAD technology",
    ],
  },
];

export interface Service {
  title: string;
  description: string;
  tags: string[];
}

export const SERVICES: Service[] = [
  {
    title: "Full-Stack Web Apps",
    description:
      "End-to-end web applications — responsive front-ends, secure APIs, and databases — built with React, Laravel, Node.js and PHP.",
    tags: ["React", "Laravel", "Node.js"],
  },
  {
    title: "iOS / Mobile Apps",
    description:
      "Native iOS apps with SwiftUI — like PisoWise, a personal-finance app on the App Store powered by Apple Intelligence.",
    tags: ["SwiftUI", "iOS", "Apple Intelligence"],
  },
  {
    title: "AI Agents, RAG & LLM Apps",
    description:
      "Production AI: tool-using agents and MCP servers, RAG over your own documents, and evals, caching and model routing that keep quality up and token costs down.",
    tags: ["Agents", "RAG", "MCP", "LLMOps"],
  },
  {
    title: "LMS & E-Learning",
    description:
      "Learning Management Systems built and customised on Moodle — deployed for DepEd Region 4A and GSPTS.",
    tags: ["Moodle", "PHP", "MySQL"],
  },
  {
    title: "UI/UX Design",
    description:
      "Clean, intuitive interfaces and design systems — from wireframes to polished, animated, accessible production UI.",
    tags: ["Figma", "Design Systems", "Motion"],
  },
  {
    title: "Cloud, Servers & DevOps",
    description:
      "Deployment and server management across AWS, Vercel and more — CI/CD, Linux administration, and production maintenance.",
    tags: ["AWS", "Vercel", "Linux"],
  },
];

export interface Step {
  no: string;
  title: string;
  description: string;
}

export const STEPS: Step[] = [
  {
    no: "01",
    title: "Discover",
    description:
      "We scope the goals, users and constraints, then agree on a clear plan and timeline before a line of code is written.",
  },
  {
    no: "02",
    title: "Design",
    description:
      "Wireframes and UI that map the flow — intuitive, on-brand, and reviewed together before build.",
  },
  {
    no: "03",
    title: "Build",
    description:
      "Clean, tested front-end and back-end code, shipped in reviewable increments so you see progress early and often.",
  },
  {
    no: "04",
    title: "Launch & Support",
    description:
      "Deploy to production, monitor, and iterate — with ongoing maintenance and improvements after go-live.",
  },
];

interface ResourceItem {
  name: string;
  desc: string;
  url: string;
}
interface ResourceTab {
  key: string;
  label: string;
  icon: string;
  items: ResourceItem[];
}

export const RESOURCE_TABS: ResourceTab[] = [
  {
    key: "ai-ml",
    label: "Learn AI / ML",
    icon: "brain",
    items: [
      { name: "DeepLearning.AI", desc: "Courses across ML, deep learning, and generative AI.", url: "https://www.deeplearning.ai/courses/" },
      { name: "fast.ai — Practical Deep Learning", desc: "Top-down, code-first deep learning course.", url: "https://course.fast.ai/" },
      { name: "Hugging Face LLM Course", desc: "Build, fine-tune, and deploy language models.", url: "https://huggingface.co/learn/llm-course" },
      { name: "Google ML Crash Course", desc: "Fast, practical machine-learning fundamentals.", url: "https://developers.google.com/machine-learning/crash-course" },
      { name: "Hugging Face Deep RL Course", desc: "Hands-on reinforcement learning.", url: "https://huggingface.co/learn/deep-rl-course" },
      { name: "Kaggle Learn", desc: "Bite-sized, practical data-science lessons.", url: "https://www.kaggle.com/learn" },
    ],
  },
  {
    key: "ai-eng",
    label: "AI Engineering & LLMs",
    icon: "robot",
    items: [
      { name: "Matt Pocock's Agent Skills", desc: "Open-source skills for an idea-to-ship agent workflow (/grill-me, /tdd).", url: "https://www.aihero.dev/skills" },
      { name: "Ponytail", desc: "A skill that makes AI coding agents write less, leaner code.", url: "https://github.com/DietrichGebert/ponytail" },
      { name: "Anthropic Prompt Engineering", desc: "Official guidance for prompting Claude.", url: "https://platform.claude.com/docs" },
      { name: "Anthropic Cookbook", desc: "Recipes and patterns for building with Claude.", url: "https://github.com/anthropics/claude-cookbooks" },
      { name: "OpenAI Cookbook", desc: "Practical examples for building with the API.", url: "https://cookbook.openai.com/" },
      { name: "LangChain Docs", desc: "Framework for LLM apps and agents.", url: "https://docs.langchain.com/" },
      { name: "A Year of Building with LLMs", desc: "Hard-won lessons from shipping to production.", url: "https://www.oreilly.com/radar/" },
      { name: "Chip Huyen's Blog", desc: "ML systems and AI-engineering deep dives.", url: "https://huyenchip.com/blog/" },
    ],
  },
  {
    key: "fundamentals",
    label: "Developer Fundamentals",
    icon: "code",
    items: [
      { name: "The Odin Project", desc: "A complete, free full-stack curriculum.", url: "https://www.theodinproject.com/" },
      { name: "freeCodeCamp", desc: "Hands-on coding with free certifications.", url: "https://www.freecodecamp.org/" },
      { name: "Harvard CS50x", desc: "The classic introduction to computer science.", url: "https://cs50.harvard.edu/x/" },
      { name: "MDN Web Docs", desc: "The definitive web-platform reference.", url: "https://developer.mozilla.org/" },
      { name: "roadmap.sh", desc: "Guided learning paths for every role.", url: "https://roadmap.sh/" },
      { name: "System Design Primer", desc: "Learn how to design large-scale systems.", url: "https://github.com/donnemartin/system-design-primer" },
    ],
  },
  {
    key: "practice",
    label: "Practice & Prep",
    icon: "dumbbell",
    items: [
      { name: "LeetCode", desc: "Coding-interview practice problems.", url: "https://leetcode.com/" },
      { name: "NeetCode", desc: "Curated patterns and video solutions.", url: "https://neetcode.io/" },
      { name: "Exercism", desc: "Mentored practice in 70+ languages.", url: "https://exercism.org/" },
      { name: "Codewars", desc: "Kata-based skill drills.", url: "https://www.codewars.com/" },
      { name: "Frontend Mentor", desc: "Real-world front-end build challenges.", url: "https://www.frontendmentor.io/" },
    ],
  },
  {
    key: "current",
    label: "Stay Current",
    icon: "newspaper",
    items: [
      { name: "The Batch", desc: "DeepLearning.AI's weekly AI newsletter.", url: "https://www.deeplearning.ai/the-batch/" },
      { name: "Latent Space", desc: "The AI-engineering podcast & newsletter.", url: "https://www.latent.space/" },
      { name: "Simon Willison's Blog", desc: "Sharp, frequent notes on LLMs and tools.", url: "https://simonwillison.net/" },
      { name: "Lil'Log", desc: "Lilian Weng's deep technical write-ups.", url: "https://lilianweng.github.io/" },
      { name: "TLDR", desc: "A concise daily tech newsletter.", url: "https://tldr.tech/" },
      { name: "Hacker News", desc: "The pulse of the tech industry.", url: "https://news.ycombinator.com/" },
    ],
  },
  {
    key: "tools",
    label: "Tools & References",
    icon: "toolbox",
    items: [
      { name: "Hugging Face", desc: "Models, datasets, and hosted demos.", url: "https://huggingface.co/" },
      { name: "Papers with Code", desc: "State-of-the-art papers with implementations.", url: "https://paperswithcode.com/" },
      { name: "arXiv", desc: "Open-access preprints across CS and ML.", url: "https://arxiv.org/" },
      { name: "Kaggle", desc: "Datasets, notebooks, and competitions.", url: "https://www.kaggle.com/" },
      { name: "DevDocs", desc: "Fast, unified API documentation.", url: "https://devdocs.io/" },
    ],
  },
];

interface FlowStep {
  icon: string;
  title: string;
  description: string;
}
interface Certification {
  name: string;
  issuer: string;
  year?: string;
  credentialId?: string;
  skills?: string;
  category?: string;
  image?: string;
  verifyUrl?: string;
}
interface Achievement {
  icon: string;
  title: string;
  description: string;
  image?: string;
}
interface CredentialsContent {
  title: string;
  subtitle: string;
  description: string;
  aiWorkflow: FlowStep[];
  certifications: Certification[];
  achievements: Achievement[];
}

// Bundled default so the section is populated before/without a fetch.
export const DEFAULT_CREDENTIALS: CredentialsContent = {
  title: "AI Practice & Credentials",
  subtitle: "// ai-practice.md",
  description:
    "The AI workflow I use to ship real products — plus the milestones and credentials behind the work.",
  aiWorkflow: [
    {
      icon: "compass",
      title: "Context & Prompt Design",
      description:
        "I engineer the context first — clear specs, examples, and constraints — so the model works from the same mental model I do. Good prompting is half the build.",
    },
    {
      icon: "code",
      title: "AI Pair Programming",
      description:
        "I build alongside Claude, Cursor, and Copilot in tight generate–refactor–review loops, while architecture and taste stay firmly human-owned.",
    },
    {
      icon: "database",
      title: "RAG & Knowledge Grounding",
      description:
        "For domain-heavy work I ground models in real data — docs, databases, embeddings — so answers are specific and verifiable, not generic.",
    },
    {
      icon: "diagram-project",
      title: "Automation Pipelines",
      description:
        "I wire multi-step agents and workflows in n8n and code, turning repetitive research, content, and ops work into reliable background jobs.",
    },
    {
      icon: "shield-halved",
      title: "Evaluation & Guardrails",
      description:
        "Every AI feature ships with checks — output validation, fallbacks, and human review on the paths that matter — so reliability isn't left to luck.",
    },
    {
      icon: "rocket",
      title: "Ship, Measure, Iterate",
      description:
        "I deploy, watch real usage, and tighten prompts, data, and UX until the feature is genuinely useful — not just a demo.",
    },
  ],
  certifications: [
    {
      category: "AI & Machine Learning",
      name: "AWS Certified AI Practitioner",
      issuer: "Amazon Web Services (AWS)",
      skills: "AI/ML · Generative AI on AWS",
    },
    {
      category: "AI & Machine Learning",
      name: "Google AI Certified",
      issuer: "Google",
      skills: "Generative AI",
    },
    {
      category: "AI & Machine Learning",
      name: "No-Code AI App Builder Certification",
      issuer: "Airtable",
      year: "2026",
      credentialId: "jyfqqb3hk2j8",
      skills: "Generative AI · Software Development",
    },
    {
      category: "Education & E-Learning",
      name: "Moodle Educator Certified",
      issuer: "Nephila Web",
      skills: "Moodle",
    },
  ],
  achievements: [
    {
      icon: "trophy",
      title: "Champion — AI Summit Hackathon 2025",
      description:
        "Took first place at the AI Summit Hackathon 2025 held at Reed Elsevier Shared Services Philippines (LexisNexis).",
    },
    {
      icon: "award",
      title: "Best in Web Development — Capstone",
      description:
        "Awarded Best in the Web Development category for my college capstone project.",
    },
    {
      icon: "medal",
      title: "2nd Place — Java Programming Competition",
      description: "Runner-up in an inter-collegiate Java programming competition.",
    },
    {
      icon: "terminal",
      title: "Competitive programming & hackathons",
      description:
        "Competed in Algolympics at UP Diliman (2018), Shopee Code League (2020), and UHACK (2017 & 2019).",
    },
    {
      icon: "calendar-check",
      title: "Conferences & summits",
      description:
        "Stay current through industry events — Moodle Moot Philippines, MarTech Summit Manila, and AWS events.",
    },
    {
      icon: "mobile-screen-button",
      title: "Published on the Apple App Store",
      description:
        "Shipped PisoWise, a native SwiftUI app with on-device Apple Intelligence.",
    },
    {
      icon: "briefcase",
      title: "7+ years shipping full-stack products",
      description:
        "Production web and mobile software across LMS, fintech, and automation.",
    },
  ],
};
