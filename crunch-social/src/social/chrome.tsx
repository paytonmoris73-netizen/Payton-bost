import { CrunchLink } from "./crunch";
import { Link, useNavigate } from "react-router-dom";
import { BrandMark } from "../brand";
import { G, Icon } from "../icons";
import { useMe, useStore } from "../store";
import { Avatar, Modal } from "../ui";
import { notifKey } from "./slice";

export function useUnread() {
  const me = useMe();
  const notifs = useStore((s) => s.notifs.filter((n) => (!n.to || n.to === me?.id) && !n.read && me?.notify[notifKey(n.type)] !== false).length);
  const dms = useStore((s) => s.threads.reduce((t, x) => t + ((!x.members || x.members.includes(me?.id ?? "")) && !(x.requestFor ?? []).includes(me?.id ?? "") ? x.unreadBy?.[me?.id ?? ""] ?? 0 : 0), 0));
  const requests = useStore((s) => s.followRequests.filter((r) => r.to === me?.id).length);
  return { notifs, dms, requests };
}

const Dot = ({ n }: { n: number }) => (n > 0 ? <span key={n} className="pop absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-[10px] font-bold on-accent shadow">{n > 99 ? "99+" : n}</span> : null);

/** Crunch Social's own toolbar: logo, search, notifications, messages, create, profile. */
export function SocialBar({ title = "Social", sub, onCreate }: { title?: string; sub?: string; onCreate: () => void }) {
  const me = useMe()!; const u = useUnread();
  const btn = "glass press relative grid h-10 w-10 place-items-center rounded-full";
  return (
    <div className="mb-4 flex items-center gap-3">
      <Link to="/" className="press flex min-w-0 items-center gap-2.5" aria-label="Crunch Social home">
        <BrandMark size={40} />
        <div className="min-w-0"><h1 className="h-display block truncate text-[1.65rem] leading-none md:text-3xl">{title.startsWith("Crunch ") ? <><span className="hidden sm:inline">Crunch </span>{title.slice(7)}</> : title}</h1>{sub && <span className="mt-0.5 block truncate text-xs text-brown">{sub}</span>}</div>
      </Link>
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <Link to="/search" className={btn} aria-label="Search Crunch Social"><Icon n="search" size={18} /></Link>
        <Link to="/notifications" className={btn} aria-label={`Notifications, ${u.notifs + u.requests} new`}><Icon n="bell" size={18} /><Dot n={u.notifs + u.requests} /></Link>
        <Link to="/messages" className={`${btn} hidden sm:grid`} aria-label={`Messages, ${u.dms} unread`}><Icon n="msg" size={18} /><Dot n={u.dms} /></Link>
        <button type="button" onClick={onCreate} className="press accent-sheen relative grid h-10 w-10 place-items-center overflow-hidden rounded-full accent-fill sm:w-auto sm:gap-1.5 sm:px-4 sm:[display:inline-flex] sm:items-center" aria-label="Create"><Icon n="plus" size={19} /><span className="hidden text-sm font-bold sm:inline">Create</span></button>
        <Link to={`/u/${me.id}`} aria-label="Your social profile" className="press hidden rounded-full shadow-[0_0_0_2px_rgb(var(--white)/.9)] sm:block"><Avatar emoji={me.emoji} size={40} /></Link>
      </div>
    </div>
  );
}

export const CREATE_OPTIONS = [
  { to: "/create/short", icon: "play", t: "Create a Short", d: "Vertical video up to 60 seconds. Record or upload, trim, add text and a recipe.", tone: "accent-fill" },
  { to: "/create/video", icon: "video", t: "Upload a long-form video", d: "Tutorials, walkthroughs and reviews with chapters, captions and a full recipe.", tone: "ink-fill text-ivory" },
  { to: "/create/post", icon: "image", t: "Create a post", d: "Photos, carousels, recipes, reviews, questions and polls.", tone: "sel-fill" },
] as const;

/** The Create Center: three formats, plus stories, drafts and the existing Crunch creation tools. */
export function CreateMenu({ open, onClose, onStory }: { open: boolean; onClose: () => void; onStory?: () => void }) {
  const nav = useNavigate(); const drafts = useStore((s) => s.drafts.length);
  return (
    <Modal open={open} onClose={onClose} title="Create">
      <div className="stagger grid gap-3">
        {CREATE_OPTIONS.map((o) => (
          <Link key={o.to} to={o.to} onClick={onClose} className="tile lift press flex items-center gap-4 rounded-[1.4rem] p-4">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-[1.1rem] ${o.tone}`}><Icon n={o.icon} size={26} fill={o.icon === "play"} /></span>
            <span className="min-w-0"><b className="block">{o.t}</b><span className="block text-xs leading-snug text-brown">{o.d}</span></span>
          </Link>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button type="button" onClick={() => { onClose(); if (onStory) onStory(); else nav("/posts?story=new"); }} className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="camera" /> Story</button>
        <Link to="/create/drafts" onClick={onClose} className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="note" /> Drafts{drafts ? ` (${drafts})` : ""}</Link>
        <CrunchLink to="/creator/new" onClick={onClose} className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold"><G g="📝" size={20} /> Recipe</CrunchLink>
        <CrunchLink to="/combiner" onClick={onClose} className="tile press flex flex-col items-center gap-1 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="combine" /> Combine</CrunchLink>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <CrunchLink to="/chef?tab=generate" onClick={onClose} className="tile press flex items-center justify-center gap-2 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="sparkle" size={17} /> Generate a recipe</CrunchLink>
        <CrunchLink to="/combiner?scan=1" onClick={onClose} className="tile press flex items-center justify-center gap-2 rounded-[1.1rem] p-3 text-xs font-semibold"><Icon n="camera" size={17} /> Scan ingredients</CrunchLink>
      </div>
    </Modal>
  );
}
