import type { BlogSeedInput } from "./blog-content";

/**
 * Event and perspective posts. Photographs live in /public/blog/forum-2026.
 * Captions name a person only where a name placard is visible in the same frame.
 */
const IMG = (n: number) => `/blog/forum-2026/${String(n).padStart(2, "0")}.jpg`;

const fig = (n: number, alt: string, caption: string) =>
  `<figure><img src="${IMG(n)}" alt="${alt}" width="1600" height="1067" loading="lazy" decoding="async" /><figcaption>${caption}</figcaption></figure>`;

const gallery = (items: [number, string, string][]) =>
  `<div class="gallery">${items.map(([n, alt, cap]) => fig(n, alt, cap)).join("")}</div>`;

const PHOTO_ESSAY_SLUG = "moscow-2026-the-panel-in-pictures";

export const EVENT_POST_INPUTS: BlogSeedInput[] = [
  // ── 1. Forum recap ────────────────────────────────────────────────────────
  {
    title: "Russia–Africa Forum, Moscow 2026: A Session on Platform-Based Health",
    category: "Events",
    date: "2026-11-30",
    coverImage: IMG(25),
    coverAlt: "Seven panellists seated on stage beneath the Russia–Africa forum backdrop, with two green screens showing the session title",
    excerpt:
      "Our founder, Claire Atieno Otieno, joined a seven-person panel on platform-based approaches to advancing the health of nations at the Russia–Africa Economic and Humanitarian Forum in Moscow.",
    content: `
      <p>On 28&ndash;29 October 2026, Moscow hosted the Russia&ndash;Africa Economic and Humanitarian Forum, held alongside the Third Russia&ndash;Africa Summit under the Roscongress banner. Among the sessions was one whose title could have been written for our own work: <em>Platform-Based Approaches to Advancing the Health of Nations</em>.</p>
      <h2>The session</h2>
      <p>Seven panellists took the stage. Name placards identified them as Maxim Patrushev, Andrey Klimov, Mohamed Samy Hamed Mohamed, Claire Atieno Otieno, Maxim Domashchenko, Zaur Zhilokov and Anna Mesheryakova. The session title ran on the screens in both Russian and English, and several of the speakers followed the discussion through interpretation headsets, a reminder that this was a conversation across languages as much as across health systems.</p>
      ${fig(23, "The panel seen from the side of the stage, with the forum backdrop and two session screens behind", "The panel seen from the side of the stage.")}
      <h2>JM-Qafri in the room</h2>
      <p>Our founder, <strong>Claire Atieno Otieno</strong>, took part in the session as one of the seven panellists.</p>
      ${fig(4, "Claire Atieno Otieno seated at the panel table behind her name placard, holding a microphone lead", "Claire Atieno Otieno at the panel table.")}
      ${fig(13, "Claire Atieno Otieno resting her chin on her hand as she listens to a fellow panellist", "Listening closely to a fellow panellist.")}
      <p>This post is a record of the occasion rather than a transcript of the discussion, and we have deliberately not put words into anyone&rsquo;s mouth.</p>
      ${fig(9, "Two panellists seated side by side, one gesturing as he speaks into a microphone", "Two panellists in conversation during the session.")}
      <h2>Why the theme matters to us</h2>
      <p>&ldquo;Platform-based&rdquo; can mean many things. For us it points at something practical: shared, trustworthy infrastructure &mdash; clear records, clear accountability, a dependable route from a community to the services it needs &mdash; is what lets a health programme grow beyond a single clinic or a single donor.</p>
      <p>It is the thinking behind our <a href="/pharma/mobileclinic">mobile clinic work</a> and our <a href="/petition">petition for mandatory annual free healthcare via mobile clinics for Kenyans</a>, and it is the same instinct that shapes how we build this platform: every document hashed, every approval and signature recorded.</p>
      ${fig(20, "Claire Atieno Otieno seated behind her placard with a microphone in front of her, looking to her left", "Claire Atieno Otieno during the session.")}
      <h2>After the session</h2>
      ${fig(30, "The seven panellists standing in a line in front of the forum backdrop after the session", "The panellists together after the session.")}
      <p>For more from the room, see <a href="/blog/${PHOTO_ESSAY_SLUG}">Moscow 2026: the panel in pictures</a>.</p>
    `,
  },

  // ── 2. Photo essay ────────────────────────────────────────────────────────
  {
    title: "Moscow 2026: The Panel in Pictures",
    category: "Events",
    date: "2026-11-29",
    coverImage: IMG(24),
    coverAlt: "The panel on stage in front of rows of audience chairs, with the forum screens behind",
    excerpt:
      "Twenty-three photographs from the Russia–Africa forum session on platform-based approaches to health: the faces, the gestures and the room.",
    content: `
      <p>A session is more than its title. These photographs, taken during the Russia&ndash;Africa Economic and Humanitarian Forum session on platform-based approaches to advancing the health of nations, are about the people and the room. Names appear only where a placard is visible in the frame.</p>
      <h2>On the panel</h2>
      ${gallery([
        [2, "Maxim Domashchenko seated at the panel table behind his name placard", "Maxim Domashchenko."],
        [3, "Anna Mesheryakova seated with her hands clasped behind her name placard", "Anna Mesheryakova."],
        [5, "Mohamed Samy Hamed Mohamed seated upright behind his name placard", "Mohamed Samy Hamed Mohamed."],
        [10, "Andrey Klimov speaking, with his name placard in the foreground", "Andrey Klimov."],
        [6, "Maxim Domashchenko glancing to the left, a microphone beside him", "Maxim Domashchenko listening to a fellow panellist."],
        [14, "Mohamed Samy Hamed Mohamed seated with his hands on his knees behind his name placard", "Mohamed Samy Hamed Mohamed."],
      ])}
      <h2>Mid-conversation</h2>
      ${gallery([
        [26, "Andrey Klimov gesturing as he talks to Mohamed Samy Hamed Mohamed, who looks back at him", "Andrey Klimov and Mohamed Samy Hamed Mohamed in conversation."],
        [15, "Mohamed Samy Hamed Mohamed speaking, his name placard visible below", "Mohamed Samy Hamed Mohamed makes a point."],
        [17, "A panellist in a pinstripe suit gesturing with one hand as he speaks into a microphone", "A panellist makes a point."],
        [11, "A smiling panellist with a pin on his lapel leaning toward his microphone", "A moment of humour."],
        [12, "A panellist with grey hair gesturing with an open hand", "Explaining a point."],
        [21, "A woman in a dark jacket speaking with both hands raised", "A panellist speaks."],
      ])}
      <h2>Listening</h2>
      ${gallery([
        [7, "Claire Atieno Otieno in a close portrait, glasses resting on her hair, looking to the left", "Claire Atieno Otieno."],
        [19, "Claire Atieno Otieno smiling with her hands clasped and an interpretation headset on", "Claire Atieno Otieno, smiling, with an interpretation headset."],
        [16, "A panellist with rimless glasses and an earpiece looking at the camera", "A panellist with an interpretation earpiece."],
        [18, "A woman with blonde hair and an earpiece looking off to the side", "A panellist listens."],
      ])}
      <h2>From the floor</h2>
      <p>Part of the session was handed to the audience, and questions came from across the room.</p>
      ${gallery([
        [1, "A man in a tan coat holding a microphone and gesturing with one hand, with an audience member in the foreground", "A participant asks a question from the floor."],
        [22, "An older man with white hair and glasses speaking into a handheld microphone", "Another question from the audience."],
      ])}
      <h2>Wide angles</h2>
      ${gallery([
        [8, "Three panellists seen from behind two audience members", "Seen over the shoulders of the audience."],
        [27, "The full panel on stage with a speaker box in the foreground", "The full panel."],
        [28, "The panel on stage seen past the shoulder of an audience member wearing an earpiece", "Past the shoulder of an audience member."],
        [29, "The panel on stage with audience chairs and listeners in the foreground", "The audience in front of the stage."],
      ])}
      <p>For the story of the session itself, read <a href="/blog/russia-africa-forum-moscow-2026-a-session-on-platform-based-health">Russia&ndash;Africa Forum, Moscow 2026: a session on platform-based health</a>.</p>
    `,
  },

  // ── 3. Lecture recap (from the transcript of our video) ──────────────────
  {
    title: "Legality in Illegality: Prof. Wajackoyah on Law, Migration and the Next Generation",
    category: "Perspectives",
    date: "2026-11-28",
    coverImage: "/blog/wajackoyah/thumb.jpg",
    coverAlt: "A bearded speaker seated in a gallery with a laptop, beneath contemporary paintings on a white brick wall",
    excerpt:
      "A lecture and student Q&A in Moscow on how immigration, a civil matter, is increasingly treated as a criminal one, and what a fairer approach might look like.",
    content: `
      <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/5odcMlTtpZA" title="Legality in Illegality: Prof. George Luchiri Wajackoyah on Law, Migration, and the Next Generation" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>
      <p>In a room hung with contemporary art, Prof. George Luchiri Wajackoyah gave a lecture and took questions from students on a subject that touches almost every family that has ever crossed a border: what happens when immigration, a civil matter, is increasingly policed as though it were criminal. We recorded the session and published it on our channel. This is a summary of what he argued.</p>
      <blockquote><p>Views expressed are the speaker&rsquo;s own. This summary is based on the video&rsquo;s auto-generated captions and is not legal advice, nor an endorsement of any political position or party.</p></blockquote>
      <h2>The core idea: civil law versus criminal law</h2>
      <p>The speaker&rsquo;s starting point is a distinction most travellers never think about. Applying for a visa, arriving at a border and being processed by an immigration officer are civil steps. Overstaying a visa or failing to register is, in most jurisdictions, a civil violation that can lead to removal. The problem, he argued, begins when the two systems merge: when a technical immigration breach also becomes a criminal charge, with detention and little chance of bail.</p>
      <p>He used the term &ldquo;crime migration&rdquo;. Scholars call this fusion <em>crimmigration</em>, a word coined by the legal scholar Juliet Stumpf, whom he cited.</p>
      <h2>&ldquo;Legal but treated as illegal&rdquo;</h2>
      <p>The title of the talk captures his central worry. A person can be fully lawful and still be treated as a suspect. His examples included overstaying a visa, errors on asylum forms, crossing a border to ask for asylum, and working while a status application is pending. In each, he argued, an ordinary person can be pulled into the criminal system through a technicality.</p>
      <h2>The 1996 law at the centre of his research</h2>
      <p>Much of his doctoral work focuses on Section 287(g) of the United States&rsquo; 1996 immigration reform law. It lets the federal government sign agreements that allow state and local police to carry out immigration enforcement duties that used to belong to federal agents alone. In his view, this widened who can be stopped and questioned, lowered the practical bar for &ldquo;reasonable suspicion&rdquo;, and eroded trust inside communities, as neighbours began informing on neighbours. He also argued that courts have been reluctant to intervene because Congress holds broad authority over immigration.</p>
      <h2>Expectations and reality</h2>
      <p>Most migrants, he said, move for safety, work, education and dignity, not crime. The reality many meet instead is surveillance, fear and alienation. He also pointed to the wider world: enforcement looks very different in different countries, and newcomers have a responsibility to learn and respect local law &mdash; but, he argued, that is no reason to treat every technical breach as a crime.</p>
      <h2>What he would change</h2>
      <ul>
        <li>Decriminalise immigration offences and restore immigration to the civil sphere.</li>
        <li>Build legal systems around human rights and dignity.</li>
        <li>Create immigration tribunals and commissions that can exercise discretion.</li>
      </ul>
      <h2>From the Q&amp;A</h2>
      <p><strong>What drew him to the subject?</strong> His own experience. He described arriving in the United Kingdom as a refugee, working in many jobs, then qualifying as a lawyer and practising immigration law, and said that seeing how people were treated shaped his work.</p>
      <p><strong>Should migrants report each other?</strong> A student asked how migrants should respond when others in their community break the law. His answer was that informing on neighbours destroys the fabric of a community, and that it is better to speak to the person, or involve a community leader, before going to the authorities.</p>
      <p><strong>Third-country asylum deals.</strong> Asked about the United Kingdom&rsquo;s arrangement to send asylum seekers to Rwanda, he walked through the tests such a deal must pass under refugee law and domestic judicial review, and said he did not expect it to survive them.</p>
      <p><strong>Advice for young Africans.</strong> On why so many young people leave the continent, he pointed to outdated schooling and rapid population growth. He described his party&rsquo;s education platform: a four-day school week, with about 70% of learning devoted to entrepreneurship and technical skills, so that young people can build a livelihood at home. He was frank that population planning has no quick answer.</p>
      <p><strong>Leadership.</strong> Asked how he nurtures leaders, he said he looks out for promising students from difficult backgrounds and brings them into his law practice.</p>
      <h2>A closing thank-you</h2>
      <p>He ended by thanking the people who made the visit possible, naming Kate and Claire, and introducing Claire &mdash; our founder, Claire Atieno Otieno &mdash; as his niece.</p>
      <p>Watch the full recording above, and tell us what you think through our <a href="/contact">contact page</a>.</p>
    `,
  },
];
