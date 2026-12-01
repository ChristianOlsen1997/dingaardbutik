import stories from "./profile-stories.json";
import { descriptionFor } from "./production";
import type { ContentFarm } from './content-types';

type Story = { intro?: string; paragraphs: string[]; source: string };
const records: Record<string, Story> = stories;
export function profileContent(farm: ContentFarm & { description: string }) {
  if (farm.editorial) return { intro: farm.editorial.intro, paragraphs: farm.editorial.paragraphs, source: farm.editorial.source_url ?? undefined };
  const story = records[farm.id];
  const description = descriptionFor(farm);
  if (story) return { intro: story.intro ?? description, paragraphs: story.paragraphs, source: story.source };
  const sentences = description.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(text => text.trim()) ?? [description];
  if (description.split(/\s+/).length > 45 && sentences.length > 1) {
    return { intro: sentences[0], paragraphs: [sentences.slice(1).join(' ')], source: undefined };
  }
  return { intro: description, paragraphs: [], source: undefined };
}
