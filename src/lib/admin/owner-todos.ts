import type { SiteConfig } from "@/config/site";

/**
 * Works out which business details in src/config/site.ts the owner has not
 * filled in yet, by looking at the values themselves. Nothing is hard-coded
 * as "done" or "to do": fill a value in and it drops off the list.
 *
 * Pure function of the config, no "server-only" import.
 */

export interface OwnerTodo {
  /** Where the value lives in src/config/site.ts, for example "selling.offerTime". */
  path: string;
  /** What it is, in plain words. */
  label: string;
  /** What the site does in the meantime. */
  meanwhile: string;
}

export function ownerTodos(config: SiteConfig): OwnerTodo[] {
  const todos: OwnerTodo[] = [];
  const add = (missing: boolean, todo: OwnerTodo) => {
    if (missing) todos.push(todo);
  };

  // "example" domains are reserved for placeholders and can never receive mail.
  add(/\.example$|@example\.(com|org|net)$/i.test(config.contact.email), {
    path: "contact.email",
    label: "The email address people should write to",
    meanwhile: "The site shows a placeholder address that cannot receive mail.",
  });

  const selling = config.selling;
  add(!selling.payoutMethods || selling.payoutMethods.length === 0, {
    path: "selling.payoutMethods",
    label: "How you pay people for their cards",
    meanwhile: "The sell form asks only whether they would rather be paid from home or in person.",
  });
  add(!selling.offerTime, {
    path: "selling.offerTime",
    label: "How long an offer usually takes you",
    meanwhile: "The site does not promise a time.",
  });
  add(!selling.postagePaidBy, {
    path: "selling.postagePaidBy",
    label: "Who pays postage when cards are mailed to you",
    meanwhile: "The site says this is agreed by email.",
  });
  add(!selling.minimumCollection, {
    path: "selling.minimumCollection",
    label: "The smallest collection you will look at",
    meanwhile: "The site does not mention a minimum.",
  });
  add(!selling.inPerson, {
    path: "selling.inPerson",
    label: "Whether people can bring cards to you in person, and where",
    meanwhile: "The site only mentions meeting at shows on the schedule.",
  });

  const legal = config.legal;
  add(!legal.businessAddress, {
    path: "legal.businessAddress",
    label: "The postal address of the business",
    meanwhile: "The privacy and terms pages leave the address out.",
  });
  add(!legal.governingLaw, {
    path: "legal.governingLaw",
    label: "The law that governs your dealings",
    meanwhile: "The terms page leaves it out.",
  });
  add(!legal.submissionRetention, {
    path: "legal.submissionRetention",
    label: "How long you keep what people send through the forms",
    meanwhile: "The privacy page does not name a period.",
  });
  add(legal.draft, {
    path: "legal.draft",
    label: "Have the privacy and terms pages checked, then set this to false",
    meanwhile: "Both pages carry a note saying they are a draft.",
  });

  const socialNames: Record<keyof typeof config.social, string> = {
    instagram: "Instagram",
    tiktok: "TikTok",
    youtube: "YouTube",
    whatnot: "Whatnot",
  };
  for (const [key, name] of Object.entries(socialNames) as [keyof typeof config.social, string][]) {
    add(!config.social[key], {
      path: `social.${key}`,
      label: `Your ${name} profile link`,
      meanwhile: `No ${name} link is shown. Leave it empty if you do not use ${name}.`,
    });
  }

  return todos;
}

export interface OwnerCheck {
  path: string;
  label: string;
  /** The value in the config right now. */
  value: string;
}

/** Values that are filled in but were marked "confirm this" in the config. Shown so the owner can read them over. */
export function ownerChecks(config: SiteConfig): OwnerCheck[] {
  return [
    { path: "legalName", label: "Registered business name", value: config.legalName },
    { path: "timeZone", label: "Time zone that decides what “today” is on the schedule", value: config.timeZone },
    { path: "contact.responseTime", label: "How quickly you usually reply", value: config.contact.responseTime },
    { path: "serviceArea", label: "Where you deal with people", value: config.serviceArea },
  ];
}
