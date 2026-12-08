import {
  Atom,
  BookOpen,
  BrainCircuit,
  Cpu,
  FlaskConical,
  HeartPulse,
  Landmark,
  Leaf,
  UsersRound,
} from "lucide-react";

export const researchStats = [
  {
    value: "100+",
    label: "Faculty profiles",
    caption: "Expertise across disciplines",
    icon: UsersRound,
  },
  {
    value: "60+",
    label: "Research projects",
    caption: "Questions in progress",
    icon: FlaskConical,
  },
  {
    value: "12",
    label: "Research domains",
    caption: "Ideas with room to grow",
    icon: BrainCircuit,
  },
  {
    value: "30+",
    label: "Partner institutions",
    caption: "Connections beyond campus",
    icon: BookOpen,
  },
];

export const researchDomains = [
  {
    title: "Artificial Intelligence & Data",
    description:
      "Machine learning, responsible AI, analytics, and the systems shaping a data-rich world.",
    icon: BrainCircuit,
  },
  {
    title: "Climate & Sustainability",
    description:
      "Research into resilient communities, environmental stewardship, and sustainable futures.",
    icon: Leaf,
  },
  {
    title: "Health & Wellbeing",
    description:
      "Interdisciplinary approaches to public health, health systems, and quality of life.",
    icon: HeartPulse,
  },
  {
    title: "Business & Economic Policy",
    description:
      "New perspectives on organizations, markets, entrepreneurship, and inclusive growth.",
    icon: Landmark,
  },
  {
    title: "Engineering & Technology",
    description:
      "Applied research spanning emerging technologies, engineering, and practical innovation.",
    icon: Cpu,
  },
  {
    title: "Society & Human Development",
    description:
      "Ideas that deepen understanding of people, education, culture, and social change.",
    icon: Atom,
  },
];

