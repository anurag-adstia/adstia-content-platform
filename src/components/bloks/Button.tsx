import { storyblokEditable, SbBlokData } from "@storyblok/react";
import Button from "@/components/ui/Button";
import { getStoryblokHref } from "@/utils/storyblokLink";
import { buttonWidth, buttonVariant } from "@/types/select";

interface ButtonBlok extends SbBlokData {
  ButtonText: string;
  ButtonUrl?: any;
  buttonWidth?: buttonWidth;
  variant?: buttonVariant;
}

export default function StoryblokButton({ blok }: { blok: ButtonBlok }) {
  return (
    <div {...storyblokEditable(blok)}>
      <Button
        text={blok.ButtonText}
        href={getStoryblokHref(blok.ButtonUrl)}
        width={blok.buttonWidth}
        variant={blok.variant}
      />
    </div>
  );
}
