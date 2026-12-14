import { vec3 } from 'three/tsl';

/** Indirect daylight, skylight, bounce and lamp contribution for baked saloon surfaces. */
export function createSaloonIndirect({ bake, lampSpread, warm, sunSky, awaySky, afterDark, sunPower, skyOpen }) {
  return () => {
    const sunSide = sunSky().mul(bake.y).mul(2.1);
    const lee = awaySky().mul(bake.w).mul(2.1);
    const lamp = warm.mul(bake.z).mul(lampSpread).mul(0.5).mul(afterDark().mul(-0.79).add(1));
    const bounce = sunPower().mul(vec3(1.0, 0.62, 0.46)).mul(0.021);
    const fill = sunSky().add(awaySky()).mul(0.045).mul(skyOpen).add(vec3(0.012, 0.008, 0.006).mul(afterDark().mul(-0.55).add(1)));
    return sunSide.add(lee).mul(skyOpen).mul(afterDark().mul(-0.52).add(1)).add(bounce).add(fill).mul(bake.x.mul(0.75).add(0.25))
      .add(lamp.mul(bake.x.mul(0.5).add(0.5)));
  };
}
