import { render, screen, within } from "@testing-library/react";
import { TrayIcon } from "@phosphor-icons/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminNav, AdminNavStatic } from "@/components/admin/admin-nav";
import { AdminLoading, AdminShell } from "@/components/admin/admin-shell";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Detail, DetailList } from "@/components/admin/detail-list";
import { EmptyState } from "@/components/admin/empty-state";
import { FlashNotice } from "@/components/admin/flash-notice";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { SourceNotice } from "@/components/admin/source-notice";
import { StatTile } from "@/components/admin/stat-tile";
import {
  MessageStatusBadge,
  PublishedBadge,
  StatusBadge,
  SubmissionStatusBadge,
} from "@/components/admin/status-badge";
import { StatusFilter } from "@/components/admin/status-filter";
import { PAGE_SIZE } from "@/lib/admin/paging";

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/admin" } }));
vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  pathname.current = "/admin";
  window.history.replaceState(null, "", "/");
});

/* --------------------------------- DataTable --------------------------------- */

interface Row {
  id: string;
  from: string;
  cards: string;
}

const rows: Row[] = [
  { id: "a", from: "Brock Harrison", cards: "Base set binder" },
  { id: "b", from: "<img src=x onerror=alert(1)>", cards: "<b>Bold</b> & loose holos" },
];

const columns: Column<Row>[] = [
  { key: "from", header: "From", rowHeader: true, cell: (row) => row.from },
  { key: "cards", header: "What they have", cell: (row) => row.cards },
  { key: "open", header: "Open", headerHidden: true, cell: (row) => <a href={`/admin/sell-requests/${row.id}`}>Open</a> },
];

describe("DataTable", () => {
  it("is a real table with a caption, column headings and a row heading per row", () => {
    render(<DataTable caption="Sell requests" columns={columns} rows={rows} rowKey={(row) => row.id} />);

    const table = screen.getByRole("table", { name: "Sell requests" });
    // toHaveAccessibleName on a table comes from its <caption>.
    expect(within(table).getByText("Sell requests").tagName).toBe("CAPTION");

    const headings = within(table).getAllByRole("columnheader");
    expect(headings.map((heading) => heading.textContent)).toEqual(["From", "What they have", "Open"]);
    for (const heading of headings) expect(heading).toHaveAttribute("scope", "col");

    const rowHeadings = within(table).getAllByRole("rowheader");
    expect(rowHeadings).toHaveLength(2);
    for (const heading of rowHeadings) expect(heading).toHaveAttribute("scope", "row");
    expect(rowHeadings[0]).toHaveTextContent("Brock Harrison");

    // One heading row and one row for each entry.
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByRole("cell", { name: "Base set binder" })).toBeInTheDocument();
  });

  it("keeps a hidden caption and a hidden column heading readable by screen readers", () => {
    render(<DataTable caption="Sell requests" captionHidden columns={columns} rows={rows} rowKey={(row) => row.id} />);

    expect(screen.getByRole("table", { name: "Sell requests" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Open" })).toBeInTheDocument();
  });

  it("sits in a named frame that the keyboard can reach, so it can be scrolled sideways without a mouse", () => {
    render(<DataTable caption="Sell requests" columns={columns} rows={rows} rowKey={(row) => row.id} />);

    const frame = screen.getByRole("region", { name: /Sell requests \(table, scrolls sideways/ });
    expect(frame).toHaveAttribute("tabindex", "0");
    expect(within(frame).getByRole("table")).toBeInTheDocument();
  });

  it("shows what a visitor typed as plain text, never as HTML", () => {
    render(<DataTable caption="Sell requests" columns={columns} rows={rows} rowKey={(row) => row.id} />);

    expect(screen.getByRole("rowheader", { name: "<img src=x onerror=alert(1)>" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "<b>Bold</b> & loose holos" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("with no rows still has its caption and headings and no body rows", () => {
    render(<DataTable caption="Sell requests" columns={columns} rows={[]} rowKey={(row) => row.id} />);

    const table = screen.getByRole("table", { name: "Sell requests" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(3);
    expect(within(table).getAllByRole("row")).toHaveLength(1);
  });
});

describe("EmptyState", () => {
  it("says there is nothing in words, with the explanation and the next step", () => {
    render(
      <EmptyState title="No sell requests yet" icon={TrayIcon} action={<a href="/sell">See the sell form</a>}>
        <p>When someone sends the sell form it shows up here.</p>
      </EmptyState>,
    );

    expect(screen.getByText("No sell requests yet")).toBeInTheDocument();
    expect(screen.getByText("When someone sends the sell form it shows up here.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the sell form" })).toHaveAttribute("href", "/sell");
    // The icon is decoration only.
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("works with a title alone", () => {
    render(<EmptyState title="Nothing here" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

/* -------------------------------- status badges ------------------------------- */

describe("status badges", () => {
  it.each([
    ["new", "New"],
    ["reviewing", "Reviewing"],
    ["offer_sent", "Offer sent"],
    ["accepted", "Accepted"],
    ["declined", "Declined"],
    ["completed", "Completed"],
  ])("a sell request that is %s says so in words", (status, label) => {
    const { container } = render(<SubmissionStatusBadge status={status} />);
    expect(container).toHaveTextContent(new RegExp(`^${label}$`));
  });

  it.each([
    ["new", "New"],
    ["read", "Read"],
    ["archived", "Archived"],
  ])("a message that is %s says so in words", (status, label) => {
    const { container } = render(<MessageStatusBadge status={status} />);
    expect(container).toHaveTextContent(new RegExp(`^${label}$`));
  });

  it("shows a status it does not know exactly as stored, as text", () => {
    const { container, rerender } = render(<SubmissionStatusBadge status="<i>on_hold</i>" />);
    expect(container).toHaveTextContent("<i>on_hold</i>");
    expect(container.querySelector("i")).toBeNull();

    rerender(<MessageStatusBadge status="spam" />);
    expect(container).toHaveTextContent(/^spam$/);
  });

  it("tells a draft, a published entry and a finished one apart with words", () => {
    const { container, rerender } = render(<PublishedBadge published={false} />);
    expect(container).toHaveTextContent(/^Draft$/);

    rerender(<PublishedBadge published />);
    expect(container).toHaveTextContent(/^Published$/);

    rerender(<PublishedBadge published ended />);
    expect(container).toHaveTextContent(/^Published, ended$/);

    // A draft whose date has passed is still a draft.
    rerender(<PublishedBadge published={false} ended />);
    expect(container).toHaveTextContent(/^Draft$/);
  });

  it("hides its icon from screen readers, so only the words are read", () => {
    const { container } = render(
      <StatusBadge tone="leaf" icon={TrayIcon}>
        Set up
      </StatusBadge>,
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent(/^Set up$/);
  });
});

/* --------------------------------- Pagination --------------------------------- */

describe("Pagination", () => {
  const hrefFor = (page: number) => `/admin/sell-requests?status=new&page=${page}`;
  const total = PAGE_SIZE * 2 + 13; // three pages

  it("shows nothing at all for an empty list", () => {
    const { container } = render(
      <Pagination page={1} pageCount={1} total={0} noun="sell request" hrefFor={hrefFor} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows only the count when everything fits on one page", () => {
    const { rerender } = render(<Pagination page={1} pageCount={1} total={7} noun="sell request" hrefFor={hrefFor} />);
    expect(screen.getByText("7 sell requests")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(<Pagination page={1} pageCount={1} total={1} noun="sell request" hrefFor={hrefFor} />);
    expect(screen.getByText("1 sell request")).toBeInTheDocument();
  });

  it("on a middle page says where you are and links both ways, keeping the filter", () => {
    render(<Pagination page={2} pageCount={3} total={total} noun="sell request" hrefFor={hrefFor} />);

    const nav = screen.getByRole("navigation", { name: "Pages" });
    expect(nav).toHaveTextContent(`${PAGE_SIZE + 1} to ${PAGE_SIZE * 2} of ${total} sell requests, page 2 of 3`);
    expect(within(nav).getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/admin/sell-requests?status=new&page=1",
    );
    expect(within(nav).getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/admin/sell-requests?status=new&page=3",
    );
  });

  it("on the first page 'Previous' is not a link and is marked as unavailable", () => {
    render(<Pagination page={1} pageCount={3} total={total} noun="sell request" hrefFor={hrefFor} />);

    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.getByText("Previous")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", hrefFor(2));
    expect(screen.getByRole("navigation", { name: "Pages" })).toHaveTextContent(`1 to ${PAGE_SIZE} of ${total}`);
  });

  it("on the last page 'Next' is not a link, and the range stops at the total", () => {
    render(<Pagination page={3} pageCount={3} total={total} noun="sell request" hrefFor={hrefFor} />);

    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
    expect(screen.getByText("Next")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", hrefFor(2));
    expect(screen.getByRole("navigation", { name: "Pages" })).toHaveTextContent(
      `${PAGE_SIZE * 2 + 1} to ${total} of ${total} sell requests, page 3 of 3`,
    );
  });

  it("uses the plural it is given", () => {
    render(<Pagination page={1} pageCount={1} total={2} noun="entry" nounPlural="entries" hrefFor={hrefFor} />);
    expect(screen.getByText("2 entries")).toBeInTheDocument();
  });
});

/* ----------------------------------- tiles ----------------------------------- */

describe("StatTile", () => {
  it("is one link that reads as the label, the number and the note", () => {
    render(
      <StatTile
        label="New sell requests"
        value={1234}
        note="Waiting for a first look"
        icon={TrayIcon}
        href="/admin/sell-requests?status=new"
        highlight
      />,
    );

    const tile = screen.getByRole("link", { name: /New sell requests\s*1,234\s*Waiting for a first look/ });
    expect(tile).toHaveAttribute("href", "/admin/sell-requests?status=new");
  });

  it("shows zero as a number rather than leaving it out", () => {
    render(<StatTile label="Unread messages" value={0} icon={TrayIcon} href="/admin/messages" />);
    expect(screen.getByRole("link", { name: /Unread messages\s*0$/ })).toBeInTheDocument();
  });
});

/* ------------------------------ notices and frame ------------------------------ */

describe("SourceNotice", () => {
  it("says nothing when the rows are real", () => {
    const { container } = render(<SourceNotice source="database" what="sell requests" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("labels made-up rows as sample data, in words", () => {
    render(<SourceNotice source="sample" what="sell requests" />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("Sample data");
    expect(note).toHaveTextContent("Made-up sell requests. Changes are not saved.");
  });

  it("explains an empty page when the database is not connected and points to Setup", () => {
    render(<SourceNotice source="none" what="messages" />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("The database is not connected yet, so there are no messages to show");
    expect(within(note).getByRole("link", { name: "See what is missing on the Setup page" })).toHaveAttribute(
      "href",
      "/admin/setup",
    );
  });
});

describe("AdminShell", () => {
  it("in the local preview shows a banner saying the data is made up and nothing is saved", () => {
    render(
      <AdminShell preview>
        <h1>Overview</h1>
      </AdminShell>,
    );

    const banner = screen.getByRole("note");
    expect(banner).toHaveTextContent("Preview with sample data.");
    expect(banner).toHaveTextContent("every row is made up, and nothing you change is saved");
  });

  it("shows no such banner on the real admin area", () => {
    render(
      <AdminShell preview={false} signOut={<button type="button">Sign out</button>}>
        <h1>Overview</h1>
      </AdminShell>,
    );

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByText(/sample data/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("has the admin navigation, a way back to the site and the page itself", () => {
    render(
      <AdminShell preview={false}>
        <h1>Overview</h1>
      </AdminShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/admin",
      "/admin/schedule",
      "/admin/sell-requests",
      "/admin/messages",
      "/admin/data",
      "/admin/media",
      "/admin/setup",
    ]);
    expect(screen.getByRole("link", { name: "Back to the site" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
  });

  it("the loading placeholder is announced", () => {
    render(<AdminLoading label="Checking the setup" />);
    expect(screen.getByRole("status")).toHaveTextContent("Checking the setup…");
  });
});

describe("AdminNav", () => {
  it("marks the overview as the current page only on /admin itself", () => {
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    for (const name of ["Vending schedule", "Sell requests", "Messages", "Setup"]) {
      expect(screen.getByRole("link", { name })).not.toHaveAttribute("aria-current");
    }
  });

  it("marks a section as the current page on its list", () => {
    pathname.current = "/admin/messages";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Messages" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("keeps the section marked on a page beneath it", () => {
    pathname.current = "/admin/schedule/3f0c/edit";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Vending schedule" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("does not mark a section whose address merely starts the same", () => {
    pathname.current = "/admin/messages-archive";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Messages" })).not.toHaveAttribute("aria-current");
  });

  it("before the address is known shows the same links with none marked", () => {
    render(<AdminNavStatic />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(7);
    for (const link of links) expect(link).not.toHaveAttribute("aria-current");
  });
});

describe("StatusFilter", () => {
  it("is a named group of links with the chosen one marked in words as well as colour", () => {
    render(
      <StatusFilter
        label="Show sell requests"
        options={[
          { href: "/admin/sell-requests", label: "All", current: false },
          { href: "/admin/sell-requests?status=new", label: "New", current: true },
        ]}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Show sell requests" });
    const chosen = within(nav).getByRole("link", { name: /^New\s*\(showing\)$/ });
    expect(chosen).toHaveAttribute("aria-current", "true");
    expect(chosen).toHaveAttribute("href", "/admin/sell-requests?status=new");
    expect(within(nav).getByRole("link", { name: "All" })).not.toHaveAttribute("aria-current");
  });
});

describe("PageHeader", () => {
  it("gives the page its one main heading, its purpose, a way back and its actions", () => {
    render(
      <PageHeader
        title="Message from <Ash>"
        description="What they wrote."
        back={{ href: "/admin/messages", label: "All messages" }}
        actions={<button type="button">Mark as read</button>}
      />,
    );

    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Message from <Ash>" })).toBeInTheDocument();
    expect(screen.getByText("What they wrote.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All messages" })).toHaveAttribute("href", "/admin/messages");
    expect(screen.getByRole("button", { name: "Mark as read" })).toBeInTheDocument();
  });
});

describe("FlashNotice", () => {
  it("is announced, takes focus, and removes itself from the address so a reload does not repeat it", () => {
    window.history.replaceState(null, "", "/admin/messages?status=new&notice=deleted#top");

    render(<FlashNotice notice={{ tone: "success", message: "Deleted." }} />);

    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent("Deleted.");
    expect(notice).toHaveFocus();
    expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(
      "/admin/messages?status=new#top",
    );
  });

  it("leaves the address alone when there is nothing to remove", () => {
    window.history.replaceState(null, "", "/admin/schedule?page=2");
    render(<FlashNotice notice={{ tone: "info", message: "Nothing changed." }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Nothing changed.");
    expect(window.location.search).toBe("?page=2");
  });
});

describe("DetailList", () => {
  it("pairs each label with its answer and shows visitor text as text", () => {
    render(
      <DetailList>
        <Detail label="From">Gary Oak</Detail>
        <Detail label="Message" multiline>
          {"<script>alert(1)</script>\nSecond line"}
        </Detail>
      </DetailList>,
    );

    const terms = screen.getAllByRole("term");
    const answers = screen.getAllByRole("definition");
    expect(terms.map((term) => term.textContent)).toEqual(["From", "Message"]);
    expect(answers[0]).toHaveTextContent("Gary Oak");
    expect(answers[1].textContent).toBe("<script>alert(1)</script>\nSecond line");
    expect(document.querySelector("dd script")).toBeNull();
  });
});
