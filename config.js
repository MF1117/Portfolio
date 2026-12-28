const CONFIG = {
  displayName: "malakye",
  role: "Developer",

  // set to false to skip the click-to-enter screen
  intro: true,
  introHint: "click anywhere to enter",

  // background video or image, if the file isn't there it just shows the dark green bg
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
