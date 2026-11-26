import Svg, { Path } from "react-native-svg";

// Simplified coastline for legibility at tab-bar size.
export function DenmarkIcon({ color, size = 25 }: { color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <Path stroke={color} strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round"
      d="M14.5 2.2 13.8 5.7 15.1 8.1 14.2 10.4 11.8 11.6 12.8 13.2 15.4 13.5 15.8 15.3 13.3 16.2 12.8 18.2 11.3 19.5 11.8 22 10.1 24.4 10.8 28.5 6.7 28.5 6.8 25.4 5 23.1 3.4 20.1 3.7 16.6 4.6 12.8 5.6 9.4 8.1 8.9 9.6 6.7 10.8 4.4Z
      M14.6 20.2 16.7 18.7 18.7 19.9 19 22.1 17.2 23.8 15 23.2 13.9 21.6Z
      M22.7 15.7 25.2 14.1 26.7 16.7 25.8 18.6 27.1 20.2 25.4 22 23.7 21.6 22.1 23 20.4 21.3 21.3 19.2 20.1 17.6Z
      M20 25.1 23 24.5 24 25.8 21.4 26.8 19.7 26.3Z
      M25.2 24 26.5 24.7 26 27.1 24.9 26.5Z
      M29 20.6 30.4 21.4 29.8 23 28.5 22.2Z" />
  </Svg>;
}
