import stories from "./profile-stories.json";
import { descriptionFor } from "./production";
import type { ContentFarm } from './content-types';

type Story = { intro?: string; paragraphs: string[]; source: string; updated_at?: string };
const records: Record<string, Story> = stories;
export function profileContent(farm: ContentFarm & { description: string }) {
  const story = records[farm.id];
  // Show a newer local edit while it awaits database sync; later online edits still win.
  const localIsNewer = story?.updated_at && (!farm.editorial?.updated_at || Date.parse(story.updated_at) > Date.parse(farm.editorial.updated_at));
  if (farm.editorial && !localIsNewer) return { intro: farm.editorial.intro, paragraphs: farm.editorial.paragraphs, source: farm.editorial.source_url ?? undefined };
  const description = descriptionFor(farm);
  if (story) return { intro: story.intro ?? description, paragraphs: story.paragraphs, source: story.source };
  const sentences = description.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(text => text.trim()) ?? [description];
  if (description.split(/\s+/).length > 45 && sentences.length > 1) {
    return { intro: sentences[0], paragraphs: [sentences.slice(1).join(' ')], source: undefined };
  }
  return { intro: description, paragraphs: [], source: undefined };
}
