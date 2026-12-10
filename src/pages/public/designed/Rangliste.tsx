// Generated from the plan — the page „rangliste“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedList } from '@/components/public/DesignedList';
import { DesignedDisplay } from '@/components/public/DesignedDisplay';
import { PAGE_BLOCKS } from '@/config/designs';
import { useRanglistePage } from '@/lib/journey/pages/Rangliste';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { list: DesignedList, display: DesignedDisplay } as unknown as BlockDrawers;

export default function Rangliste() {
  return <DesignedPage slug="rangliste" blocks={PAGE_BLOCKS['rangliste']} page={useRanglistePage()} draw={DRAW} />;
}
