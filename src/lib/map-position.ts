// Shared Mercator projection for the region outlines and shop coordinates (also research/prepare_locations.py).
export function mapPosition(longitude: number, latitude: number) {
  const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const ax = (545.5 - 90.9) / (11.975559929457779 - 8.44687340696684);
  const ay = (449.5 - 738.1) / (merc(56.000749030975314) - merc(54.727718541943865));
  return { x: Math.round((90.9 + ax * (longitude - 8.44687340696684)) * 10) / 10, y: Math.round((738.1 + ay * (merc(latitude) - merc(54.727718541943865))) * 10) / 10 };
}
