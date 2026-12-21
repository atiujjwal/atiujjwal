import { ComingSoon } from '../../../../_shell/coming-soon';
import { HUB_NAV } from '../../../../_shell/nav';

export default function Page(props: { params: Promise<{ slug: string[] }> }) {
  return <ComingSoon slug={props.params.then((p) => p.slug)} items={HUB_NAV} />;
}
