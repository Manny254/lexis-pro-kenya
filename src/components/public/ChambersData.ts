import type { CaseType } from '@/types';

export interface PracticeAreaItem {
  number: string;
  title: string;
  caseType: CaseType;
  description: string;
  typicalMatters: string;
}

export const CHAMBERS_PRACTICE_AREAS: PracticeAreaItem[] = [
  {
    number: '01',
    title: 'Land & Conveyancing',
    caseType: 'Land Dispute',
    description:
      'Title verification, transfers, leases, charges and Environment & Land Court representation.',
    typicalMatters: 'Boundary & title claims, registry cautions, commercial leases, sale agreements.',
  },
  {
    number: '02',
    title: 'Commercial Litigation',
    caseType: 'Commercial Dispute',
    description:
      'Supply contract claims, shareholder disputes, debt recovery and Milimani Commercial appearances.',
    typicalMatters: 'Breach of supply terms, director deadlocks, security enforcement, trade disputes.',
  },
  {
    number: '03',
    title: 'Employment & Labour',
    caseType: 'Employment / Labour',
    description:
      'Employment contracts, disciplinary advisory, redundancy procedures and ELRC representation.',
    typicalMatters: 'Unfair termination claims, workplace investigations, executive separation agreements.',
  },
  {
    number: '04',
    title: 'Family & Succession',
    caseType: 'Succession / Probate',
    description:
      'Probate, letters of administration, estate distribution, trusts and children matters.',
    typicalMatters: 'Confirmation of grants, contested estate distributions, family trust deeds.',
  },
  {
    number: '05',
    title: 'Criminal Defence',
    caseType: 'Criminal Defense',
    description:
      'Bail and bond applications, plea advocacy and Magistrate or High Court defence representation.',
    typicalMatters: 'Pre-charge advisory, bond review applications, trial representation across registries.',
  },
  {
    number: '06',
    title: 'Public & Constitutional Law',
    caseType: 'Constitutional Petition',
    description:
      'Judicial review, county administrative challenges and constitutional petitions.',
    typicalMatters: 'Licensing review applications, public procurement challenges, conservatory orders.',
  },
];

export interface CounselProfile {
  initials: string;
  name: string;
  role: string;
  focus: string;
  yearNote: string;
  style: string;
}

export const CHAMBERS_COUNSEL: CounselProfile[] = [
  {
    initials: 'AW',
    name: 'Amina Waweru',
    role: 'Managing Partner',
    focus: 'Commercial Litigation & Conveyancing',
    yearNote: 'Admitted 2016',
    style:
      'Measured in conference, direct in written submissions, and disciplined about early document review.',
  },
  {
    initials: 'DO',
    name: 'David Otieno',
    role: 'Senior Advocate',
    focus: 'Environment & Land Court, Employment & Labour',
    yearNote: 'Admitted 2014',
    style:
      'Steady in contested hearings and pragmatic about settlement terms whenever evidence supports resolution.',
  },
  {
    initials: 'GM',
    name: 'Grace Muthoni',
    role: 'Practice Clerk',
    focus: 'Court Registry Filings & Client Intake',
    yearNote: 'In practice since 2018',
    style:
      'Keeps cause lists, service returns and registry filings moving cleanly across Milimani and regional courts.',
  },
];

export interface IllustrativeMatter {
  id: string;
  category: CaseType;
  categoryLabel: string;
  court: string;
  title: string;
  summary: string;
  outcome: string;
  steps: [string, string, string];
}

export const ILLUSTRATIVE_MATTERS: IllustrativeMatter[] = [
  {
    id: 'm-land',
    category: 'Land Dispute',
    categoryLabel: 'Land & Conveyancing',
    court: 'Environment & Land Court',
    title: 'Multi-parcel boundary and title rectification claim',
    summary:
      'Advised family trustees in an extended boundary survey and registry record correction across neighbouring agricultural plots.',
    outcome: 'Consented survey settlement',
    steps: [
      'Conducted historical registry searches and compiled survey deed plans for court inspection.',
      'Obtained preservation directions maintaining occupation status pending joint surveyor report.',
      'Recorded a consent survey settlement and oversaw updated title issuance at the lands registry.',
    ],
  },
  {
    id: 'm-commercial',
    category: 'Commercial Dispute',
    categoryLabel: 'Commercial Litigation',
    court: 'Milimani Commercial Courts',
    title: 'Regional logistics supply contract dispute',
    summary:
      'Represented an industrial distributor in contested invoicing, delivery-note reconciliation and court-annexed mediation.',
    outcome: 'Settled at mediation',
    steps: [
      'Audited three years of purchase orders, waybills and credit notes into a single chronology.',
      'Prepared witness statements and represented directors during pre-trial case management.',
      'Structured a phased settlement schedule adopted as an order of the court.',
    ],
  },
  {
    id: 'm-employment',
    category: 'Employment / Labour',
    categoryLabel: 'Employment & Labour',
    court: 'Employment & Labour Relations Court',
    title: 'Restructuring and disciplinary procedure review',
    summary:
      'Guided a mid-sized hospitality employer through statutory redundancy notices, consultations and ELRC defence.',
    outcome: 'Claim resolved on submissions',
    steps: [
      'Reviewed existing staff handbooks and prepared compliant consultation timelines.',
      'Attended conciliation meetings and documented final terminal-dues computations.',
      'Defended a subsequent claim through written submissions without an adverse procedural order.',
    ],
  },
  {
    id: 'm-succession',
    category: 'Succession / Probate',
    categoryLabel: 'Family & Succession',
    court: 'High Court Family Division',
    title: 'Uncontested grant and multi-county estate administration',
    summary:
      'Assisted executors in assembling asset schedules, obtaining confirmation of grant and completing transmissions.',
    outcome: 'Grant confirmed',
    steps: [
      'Collected asset documentation and coordinated beneficiary consents across two counties.',
      'Presented the petition and responded to registry requisitions prior to confirmation.',
      'Guided final transmission instruments for land parcels and bank holdings.',
    ],
  },
  {
    id: 'm-criminal',
    category: 'Criminal Defense',
    categoryLabel: 'Criminal Defence',
    court: "Magistrates' Court",
    title: 'Pre-trial bail variation and documentary defence',
    summary:
      'Secured reasonable bond terms and managed disclosure inspection in a commercial regulatory prosecution.',
    outcome: 'Bond terms varied',
    steps: [
      'Prepared an urgent bond review application supported by verified surety documentation.',
      'Inspected prosecution witness statements and raised timely disclosure requests.',
      'Conducted cross-examination on chain-of-custody records at trial.',
    ],
  },
  {
    id: 'm-constitutional',
    category: 'Constitutional Petition',
    categoryLabel: 'Public & Constitutional Law',
    court: 'High Court Judicial Review Division',
    title: 'County trade licensing administrative review',
    summary:
      'Challenged an abrupt refusal to renew operating permits where statutory notice and hearing steps were omitted.',
    outcome: 'Reconsideration ordered',
    steps: [
      'Filed an application for leave and conservatory stay orders to keep operations open.',
      'Demonstrated procedural omissions in the administrative record before the High Court.',
      'Obtained directions requiring fresh consideration following fair administrative procedure.',
    ],
  },
];

export interface ChambersInsight {
  slug: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
}

export const CHAMBERS_INSIGHTS: ChambersInsight[] = [
  {
    slug: 'first-consultation',
    category: 'Client Guidance',
    readTime: '3 min read',
    title: 'What to bring to your first consultation',
    excerpt:
      'A short checklist of identification, agreements, correspondence and timelines that helps counsel give practical advice in the first meeting.',
    sections: [
      {
        heading: 'Start with a clear timeline',
        paragraphs: [
          'Before your appointment, write down the key dates in chronological order: when an agreement was signed, when a notice arrived, or when a dispute began. A one-page timeline saves half an hour of reconstruction in the meeting room and lets your advocate focus straight away on options and deadlines.',
          'Bring a valid national ID or passport, and if you are instructing chambers on behalf of a company or estate, carry the certificate of incorporation, board resolution or grant papers showing who has authority to instruct.',
        ],
      },
      {
        heading: 'Copies of core records, even if incomplete',
        paragraphs: [
          'Bring legible copies — paper or digital — of contracts, title deeds, official searches, letters, demand notices, court summonses or charge sheets. Keep originals safely at home unless your advocate specifically asks to inspect them.',
          'If key messages sit inside email or WhatsApp threads, print or export screenshots showing dates and sender names rather than paraphrasing them from memory. Unfavorable facts matter just as much as helpful ones: sharing the full picture early avoids surprises later in court.',
        ],
      },
      {
        heading: 'Questions worth asking',
        paragraphs: [
          'Leave your first consultation knowing the immediate filing or response deadlines, the realistic range of next steps, and how fees and disbursements will be structured before any court papers are drawn.',
        ],
      },
    ],
  },
  {
    slug: 'court-mention',
    category: 'Court Process',
    readTime: '4 min read',
    title: 'How a court mention works',
    excerpt:
      'Why civil and commercial matters start with mentions, what happens on the day, and what advocates confirm before a hearing date is fixed.',
    sections: [
      {
        heading: 'A mention is for directions, not full testimony',
        paragraphs: [
          'Clients often expect witnesses to testify the first time a matter appears on the cause list. In Kenyan civil, land and labour registries, early court appearances are usually mentions rather than full hearings. The court uses a mention to confirm whether the opposing party has been served, whether responses have been filed on time, and what steps remain before trial.',
          'Many mentions are brief and procedural, sometimes lasting only a few minutes once the file is called. Your advocate attends (in person or virtually where the court directs) to record compliance and take the next milestone date.',
        ],
      },
      {
        heading: 'What must be in order before a hearing date',
        paragraphs: [
          'Before a judge or magistrate fixes a full hearing date, parties usually complete pleadings, exchange paginated document bundles and file witness statements. Where a party has not served documents or needs leave to amend, the court sets clear timelines and fixes another mention to check compliance.',
          'Missing a compliance deadline does not end a case on its own, but it delays progress and can attract costs. Chambers therefore tracks both the court mention date and the internal preparation deadline several days earlier.',
        ],
      },
      {
        heading: 'After the mention',
        paragraphs: [
          'Following each mention, you should receive a concise written update stating what directions the court issued, the exact next date, and any document or instruction needed from you before that date.',
        ],
      },
    ],
  },
  {
    slug: 'mediation-or-hearing',
    category: 'Dispute Resolution',
    readTime: '4 min read',
    title: 'Choosing between mediation and a hearing',
    excerpt:
      'How Kenyan chambers weigh court-annexed mediation against contested litigation when time, business relationships and certainty matter.',
    sections: [
      {
        heading: 'When mediation works well',
        paragraphs: [
          'In commercial supply disputes, workplace separations and family estate matters, parties often need an outcome that preserves working relationships or structures payment over time. Court-annexed or private mediation lets both sides test settlement options confidentially with a neutral mediator without surrendering their legal rights if talks stall.',
          'A mediated agreement signed by the parties and adopted by the court becomes enforceable just like a judgment, often months or years sooner than a contested trial and appeal.',
        ],
      },
      {
        heading: 'When a full hearing is necessary',
        paragraphs: [
          'Mediation depends on both sides engaging in good faith. Where an urgent injunction is needed to preserve land or assets, where a legal principle must be determined by a judge, or where an opposing party refuses to disclose facts, proceeding to a hearing is usually the right course.',
          'Preparing thoroughly for trial does not close the door to settlement. In practice, clear pleadings and well-indexed evidence often prompt serious settlement discussions before the first witness steps into the box.',
        ],
      },
      {
        heading: 'Making the decision early',
        paragraphs: [
          'At pre-trial stage, counsel reviews the documents, cost exposure and commercial urgency with you so you choose mediation or trial deliberately rather than by default.',
        ],
      },
    ],
  },
];
