import { GameController } from './game/controller';

async function bootstrap(): Promise<void> {
  // Wait for local offline fonts before first canvas render
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if browser rejects
    }
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  const controller = new GameController(canvas);
  await controller.init();
}

void bootstrap();
