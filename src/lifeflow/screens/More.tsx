import { NAV, hrefFor } from "../lib/route";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";

export function More() {
  return (
    <div className="page">
      <PageHead eyebrow="Everything" title="All of LifeFlow" />
      <div className="more-grid">
        {[...NAV, { route: "search" as const, label: "Search", icon: "search" as const, blurb: "Find anything" }, { route: "settings" as const, label: "Settings", icon: "settings" as const, blurb: "Profile, time and data" }].map((n) => (
          <Glass key={n.route} as="a" href={hrefFor(n.route)} className="more-card" pad="none">
            <Icon name={n.icon} />
            <span><strong>{n.label}</strong><small>{n.blurb}</small></span>
          </Glass>
        ))}
      </div>
    </div>
  );
}
