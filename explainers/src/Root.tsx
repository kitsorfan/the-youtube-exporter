import React from "react";
import { Composition, Folder } from "remotion";
import { Avatar, Banner, Thumbnail, Watermark } from "./channel/ChannelArt";
import { CastSheet, CelSheet, PoseSheet, PropSheet, SetSheet, WidgetSheet } from "./dev/Sheets";
import { calculateEpisodeMetadata, defaultEpisodeProps, EpisodeComposition } from "./Episode";
import { layoutFor } from "./lib/layout";
import { channels, compositionId, episodeKey, episodes } from "./lib/registry";
import { FPS, HEIGHT, WIDTH } from "./theme";

// One folder per channel: its episodes (videos, Shorts, Instagram videos), their thumbnails and the
// channel art. Composition ids are "<channel>-<id>" ("example-ep01"); the scripts take "example/ep01".

const ChannelFolder: React.FC<{ id: string }> = ({ id }) => {
  const mine = episodes.filter((ep) => ep.channel === id);
  return (
    <Folder name={id}>
      {mine.map((ep) => {
        const L = layoutFor(ep.format);
        return (
          <Composition
            key={ep.id}
            id={compositionId(id, ep.id)}
            component={EpisodeComposition}
            durationInFrames={FPS * 30}
            fps={FPS}
            width={L.W}
            height={L.H}
            defaultProps={defaultEpisodeProps(episodeKey(ep))}
            calculateMetadata={calculateEpisodeMetadata}
          />
        );
      })}
      <Folder name={`${id}-art`}>
        {mine
          .filter((ep) => ep.thumbnail || !ep.format || ep.format === "video")
          .map((ep) => {
            const vertical = ep.format === "short" || ep.format === "instagram";
            return <Composition key={ep.id} id={`thumb-${compositionId(id, ep.id)}`} component={Thumbnail} durationInFrames={1} fps={FPS} width={vertical ? 1080 : 1280} height={vertical ? 1920 : 720} defaultProps={{ episodeId: episodeKey(ep) }} />;
          })}
        <Composition id={`banner-${id}`} component={Banner} durationInFrames={1} fps={FPS} width={2560} height={1440} defaultProps={{ channel: id }} />
        <Composition id={`avatar-${id}`} component={Avatar} durationInFrames={1} fps={FPS} width={800} height={800} defaultProps={{ channel: id }} />
        <Composition id={`watermark-${id}`} component={Watermark} durationInFrames={1} fps={FPS} width={150} height={150} defaultProps={{ channel: id }} />
      </Folder>
    </Folder>
  );
};

export const RemotionRoot: React.FC = () => (
  <>
    {Object.keys(channels).map((id) => (
      <ChannelFolder key={id} id={id} />
    ))}
    <Folder name="dev">
      <Composition id="dev-poses" component={PoseSheet} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="dev-cast" component={CastSheet} durationInFrames={60} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="dev-props" component={PropSheet} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="dev-sets" component={SetSheet} durationInFrames={360} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="dev-cel" component={CelSheet} durationInFrames={26} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="dev-widgets" component={WidgetSheet} durationInFrames={60 * 40} fps={FPS} width={WIDTH} height={HEIGHT} />
    </Folder>
  </>
);
