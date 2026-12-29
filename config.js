const CONFIG = {
  displayName: "malakye",
  role: "Developer",

  // set to false to skip the click-to-enter screen
  intro: true,
  introHint: "click anywhere to enter",

  // your own wallpaper (mp4/webm/jpg/png). leave it out and you get the built in animated scene
  bannerUrl: "assets/banner.mp4",
  videoSound: false,

  // music player (bottom left). add more tracks and prev/next buttons show up
  // old track is still in assets/audio.mp3 if you want it back in the list
  tracks: [
    { title: "petal drift", artist: "overgrown radio", src: "assets/lofi.mp3" },
  ],
  bgVolume: 0.4,

  bio: "I build small, focused tools — right now that's a Discord bot " +
       "that posts a random pic of cheese on a schedule, and a growing " +
       "stack of AWS certifications. I like shipping things that work, " +
       "learning cloud infrastructure, and finding excuses to automate " +
       "things that probably didn't need automating.",

  birthDate: "2008-11-09",

  // change certificateCount when you add more certs
  certificatesUrl: "https://mf1117.github.io/certificates/",
  certificateCount: 14,

  // shown in the certificate list. thumbnails come from certificatesUrl + certs/thumbs/<id>.jpg
  // (add new ones here too, same id as the pdf name)
  certificates: [
    { id: "data-for-saas-season-1", title: "Data for SaaS - Season 1", date: "Aug 2026", tag: "Data & Storage" },
    { id: "cloud-architect-role-aws", title: "The Cloud Architect Role in the AWS Cloud", date: "Jul 2026", tag: "Architecture" },
    { id: "well-architected-for-enterprises", title: "Well-Architected For Enterprises", date: "Jul 2026", tag: "Architecture" },
    { id: "getting-started-devops-on-aws", title: "Getting Started with DevOps on AWS", date: "Jul 2026", tag: "DevOps" },
    { id: "aws-observability", title: "AWS Observability", date: "Jul 2026", tag: "Monitoring" },
    { id: "bedrock-agents-mcp-strands", title: "Integrating Amazon Bedrock powered Agents with Model Context Protocol Servers using the Strands Agents SDK", date: "Jul 2026", tag: "AI" },
    { id: "intro-claude-platform-on-aws", title: "Introduction to Claude Platform on AWS", date: "Jul 2026", tag: "AI" },
    { id: "amazon-quick-for-it-professionals", title: "Amazon Quick for IT Professionals", date: "Jul 2026", tag: "AI" },
    { id: "iam-cognito-getting-started", title: "AWS Identity and Access Management - Cognito Getting Started", date: "Jul 2026", tag: "Security" },
    { id: "amazon-cloudwatch-getting-started", title: "Amazon CloudWatch Getting Started", date: "Jul 2026", tag: "Monitoring" },
    { id: "deep-dive-amazon-ebs", title: "Deep Dive: Managing and Monitoring Amazon Elastic Block Store (Amazon EBS)", date: "Jul 2026", tag: "Data & Storage" },
    { id: "rds-sql-server-getting-started", title: "Amazon RDS for SQL Server Getting Started", date: "Jul 2026", tag: "Data & Storage" },
    { id: "aws-cloud-practitioner-essentials", title: "AWS Cloud Practitioner Essentials", date: "Jul 2026", tag: "Foundations" },
    { id: "builder-labs-intro-aws-cloud", title: "Builder Labs: Introduction to AWS Cloud", date: "Jun 2026", tag: "Foundations" }
  ],

  contacts: [
    { label: "GitHub", value: "github.com/MF1117", url: "https://github.com/MF1117" },
    { label: "Discord", value: "malakye", url: "https://discord.gg/abpb2H6U" },
  ],

  // lanyard needs you in https://discord.gg/lanyard
  discordId: "420592843908841472",

  work: [
    {
      type: "project",
      title: "daily-cheese-bot",
      description: "A Discord bot that posts a random pic of cheese, on a schedule.",
      tags: ["Node.js", "Discord.js", "EJS", "CSS"],
      link: "https://github.com/MF1117/daily-cheese-bot",
      linkLabel: "View repo",
      status: "Active"
      // repo needs to be public or the link won't work for people
    },
    {
      type: "project",
      title: "Auto Axe Swap",
      description: "Fabric mod for Minecraft 1.19.2 that swaps to the axe in your hotbar when you hit someone blocking with a shield. Has a Mod Menu config screen.",
      tags: ["Java", "Fabric", "Minecraft 1.19.2"],
      link: "https://github.com/MF1117/Auto-Axe-Swap",
      linkLabel: "View repo",
      status: "Released"
    },
    {
      type: "project",
      title: "Totem Hover",
      description: "Fabric mod for Minecraft 1.21.4. Hover a totem in your inventory and it moves to your offhand first, then swaps into a hotbar slot you choose.",
      tags: ["Java", "Fabric", "Minecraft 1.21.4"],
      link: "https://github.com/MF1117/Totem-Hover",
      linkLabel: "View repo",
      status: "Released"
    },
    {
      type: "cert",
      wall: true,
      title: "Certificate wall",
      description: "Every AWS certificate I've earned — monitoring, security, databases, DevOps, AI and architecture — with the PDFs to download.",
      tags: ["AWS", "14 earned"],
      link: "https://mf1117.github.io/certificates/",
      linkLabel: "Open the certificate wall",
      status: "Collection"
    }
  ]
};
