import type { Location, MapPosition } from "@/types/locations";

type Marker = { position: MapPosition; locations: Location[] };

function distance(a: MapPosition, b: MapPosition) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Keep the number on a real shop. A geometric midpoint can be in a fjord.
function clusterPosition(members: Location[]) {
  const centre = {
    x: members.reduce((sum, item) => sum + item.mapPosition.x, 0) / members.length,
    y: members.reduce((sum, item) => sum + item.mapPosition.y, 0) / members.length,
  };
  return members.reduce((best, item) =>
    distance(item.mapPosition, centre) < distance(best, centre) ? item.mapPosition : best,
    members[0].mapPosition,
  );
}

export function groupMarkers(items: Location[]): Marker[] {
  const groups: Marker[] = [];
  // Geographic order keeps clusters independent of search result ranking.
  for (const item of [...items].sort((a, b) => a.mapPosition.x - b.mapPosition.x || a.mapPosition.y - b.mapPosition.y)) {
    let group: Marker = { position: item.mapPosition, locations: [item] };
    // A changed anchor can touch another group. Recheck after each merge.
    for (;;) {
      let nearest = -1;
      let closest = Infinity;
      for (let i = 0; i < groups.length; i++) {
        const other = groups[i];
        const gap = distance(other.position, group.position);
        const spacing = other.locations.length > 1 && group.locations.length > 1 ? 20 : 16;
        if (gap < spacing && gap < closest) {
          nearest = i;
          closest = gap;
        }
      }
      if (nearest < 0) break;
      const [other] = groups.splice(nearest, 1);
      const locations = [...other.locations, ...group.locations];
      group = { position: clusterPosition(locations), locations };
    }
    group.locations.sort((a, b) => distance(a.mapPosition, group.position) - distance(b.mapPosition, group.position));
    groups.push(group);
  }
  return groups;
}
