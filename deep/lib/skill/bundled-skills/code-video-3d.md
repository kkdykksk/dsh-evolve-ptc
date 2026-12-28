# Code-driven video, 3D modeling and cinematography

Use for procedural animation, scripted video, motion graphics, 3D modeling, shot design or visual critique. Follow the requested medium. A still model needs geometry and presentation checks. A video also needs temporal continuity, playback and export checks.

## Decide what the viewer should notice

- Translate the brief into a subject, a visible change and a final impression. For each shot, identify the first focal point, the motion that redirects attention and the frame worth holding. Respect the user's references, format, existing assets and style.
- Choose the simplest suitable renderer already available. Vector or canvas animation works for diagrams and typography. A 3D scene is useful when parallax, changing silhouettes, contact and reflections matter. Blender scripts suit authored geometry and offline rendering. A browser renderer suits interactive scenes and live camera controls.
- Set the intended aspect ratio, duration, frame rate and output before composing. Keep resolution, quality, random seed, shot times, materials and camera parameters together. Separate scene construction, animation evaluation, camera, lighting and export so a shot can be revised without rebuilding its logic.

## Build convincing forms

1. Establish units, up axis, ground plane, pivots and a scale reference. Block out masses with simple forms. Check front, side, three-quarter and the intended camera view in a neutral material. If the silhouette fails at thumbnail size, fix proportions and negative space first.
2. Work from large volumes to structural details to surface texture. Match the method to the object. Revolve a profile for a vessel, sweep a section along a curve for a handle, instance repeated details and use a joint hierarchy for articulated parts. Place pivots on actual hinges and ankles. Keep wall thickness, clearances and contact points plausible.
3. Let edges catch light. Give manufactured edges a scale-appropriate bevel. Check normals, shading seams, intersections, floating parts and coincident faces. Spend geometry where the outline, deformation or reflections reveal it. For moving characters, inspect joint deformation, weight transfer and planted feet throughout the motion.
4. Distinguish materials through roughness, reflectivity and texture scale. Test a neutral clay pass before final shading. A large soft light can trace a curved surface. Use flags or darker surroundings to give reflective objects readable edges. Set exposure and color management consistently across shots.

## Compose the image

- Pick a dominant light direction and a clear value hierarchy. Check the frame in grayscale and at delivery size. Keep contrast, sharpness and color emphasis strongest where the eye should land. Use a restrained palette tied to the subject and mood.
- Separate foreground, subject and background with depth, light or atmospheric falloff. Use contact shadows to anchor weight. Watch for horizon lines through faces, tangencies at contours, clipped extremities, distracting highlights and backgrounds that compete with the action.
- Leave space in the direction of motion. Reserve readable areas and enough screen time for captions. In a vertical crop, recompose the shot and move text into safe areas. Inspect the opening, peak action and end frames in the actual target ratio.

## Direct the camera and motion

| Intended effect | Useful choice | Check during playback |
|---|---|---|
| Reveal scale | Move past a foreground reference toward a wider view | Near objects cross frame faster, with no accidental occlusion |
| Explain shape | Short orbit around a stable point of interest | A new face or useful profile becomes visible |
| Focus attention | Slow dolly toward a specific detail | The target stays legible and focus follows it |
| Explain a mechanism | Lock the camera or use an orthographic view | Moving parts remain easy to track |
| Follow a subject | Match its velocity with a small lead | Direction, horizon and headroom stay consistent across cuts |

Camera position controls perspective. Focal length controls field of view for a fixed sensor. To make a close view less distorted, back up and narrow the field of view to restore framing. A zoom from a fixed location cannot produce the parallax of a dolly. Use a stable up vector, avoid look-at poles, and interpolate rotations on the shortest path unless the brief calls for a deliberate spin.

Give each movement a reason. Start with the action and add camera motion only if it reveals information or supports the rhythm. Avoid a simultaneous zoom, orbit, subject spin and focus pull competing for attention. Carry motion across a cut, preserve screen direction, and let important actions settle. Use anticipation, acceleration, contact, follow-through and damping appropriate to mass. A falling object accelerates under gravity. A foot planted on the ground stays fixed until weight shifts.

## Worked shot — reveal a ceramic cup

Example parameters for a six-second product shot at 24 fps. Use a right-handed Y-up scene, a cup about 0.10 m high at the origin and a handle extending along +X. Build a hollow revolved profile with a rounded lip and a swept handle. Begin near the handle axis and move toward +Z until the handle opening reads clearly. A broad side light draws the rim, a dark card shapes the glaze reflection, and a matte ground receives the shadow.

The following JavaScript gives a reproducible camera pose. Use the renderer's equivalent of position and look-at. Adapt axes and scale to the scene.

```js
function cupShot(frame) {
  const fps = 24, frames = 6 * fps;
  const t = frame / fps;
  const u = Math.max(0, Math.min(1, (t - 0.5) / 4.5));
  const s = u * u * (3 - 2 * u);
  const angle = (12 + 60 * s) * Math.PI / 180;
  const radius = 0.46 - 0.06 * s;
  return {
    frames,
    eye: [radius * Math.cos(angle), 0.15 - 0.025 * s, radius * Math.sin(angle)],
    target: [0.012, 0.052, 0],
    up: [0, 1, 0],
    verticalFovDegrees: 26
  };
}
```

Render frames 0 through 143. The first 12 frames hold the opening composition. The move finishes at frame 120, leaving 24 frames for the final pose. Inspect frames 0, 12, 66, 120 and 143. If the handle overlaps the body at the end, change the final angle or model orientation. If the highlight clips, adjust light size or exposure before adding glow.

## Render and verify

- Evaluate time from frame number for offline export. Use a fixed simulation step with adequate substeps for fast contact, then cache or bake physics before rendering out of order. For seamless loops, match position and velocity across the boundary and omit a duplicate final frame.
- Render a cheap preview at the final frame rate. Watch it at normal speed and scrub cuts and contacts. Correct camera jitter, sliding, intersections, depth flicker, noisy shadows and frame-to-frame light changes at their source. Check the whole motion, not just attractive stills.
- For expensive renders, write a numbered image sequence, verify missing frames and encode at the intended frame rate. Check the actual export's duration, dimensions, frame count, color, alpha requirements, audio sync and first and last decoded frames. For model delivery, reopen the exported asset and inspect scale, transforms, materials and missing textures.
- Deliver the requested result and editable source when appropriate. State what rendered and what was inspected. If a renderer is unavailable, distinguish generated scene code and mathematical checks from a rendered video.
