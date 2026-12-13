export const SCENES = ['opening', 'gift', 'unwrap', 'bite', 'apology'] as const
export type Scene = (typeof SCENES)[number]

export const sceneIndex = (scene: Scene) => SCENES.indexOf(scene)

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
