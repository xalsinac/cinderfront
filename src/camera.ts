import type { CameraMode } from './types';
import { WORLD_HEIGHT, WORLD_WIDTH } from './terrain';

export class Camera {
  public worldWidth = WORLD_WIDTH;
  public worldHeight = WORLD_HEIGHT;
  public x = WORLD_WIDTH / 2;
  public y = WORLD_HEIGHT / 2;
  public zoom = 1;

  private targetX = WORLD_WIDTH / 2;
  private targetY = WORLD_HEIGHT / 2;
  private targetZoom = 1;

  private userZoomOffset = 1;
  private manualOverride = false;
  public mode: CameraMode = 'auto';

  private shakeIntensity = 0;
  public viewportWidth = 1280;
  public viewportHeight = 720;

  public setWorldSize(width: number, height: number): void {
    this.worldWidth = width;
    this.worldHeight = height;
    this.x = width / 2;
    this.y = height / 2;
    this.targetX = width / 2;
    this.targetY = height / 2;
  }

  public resize(width: number, height: number): void {
    this.viewportWidth = Math.max(1, width);
    this.viewportHeight = Math.max(1, height);
  }

  private getScreenCenterY(): number {
    // Slightly above geometric center so tanks & valleys stay clear of the bottom cockpit
    return this.viewportHeight * 0.455;
  }

  public getFitZoom(): number {
    const scaleX = this.viewportWidth / this.worldWidth;
    const scaleY = (this.viewportHeight - 90) / this.worldHeight;
    // Fill screen nicely without shrinking into narrow side pillarboxes on widescreen
    return Math.min(scaleX, Math.max(scaleY, scaleX * 0.92)) * 0.98;
  }

  /** Comfortable tactical zoom after the 3s overview intro */
  public getTacticalZoom(): number {
    const fit = this.getFitZoom();
    const wideTactical = (this.viewportWidth / 820) * 0.98;
    return Math.max(fit * 1.15, wideTactical);
  }

  public resetOverview(immediate = false): void {
    this.manualOverride = false;
    this.userZoomOffset = 1;
    this.targetX = this.worldWidth / 2;
    this.targetY = this.worldHeight / 2;
    this.targetZoom = this.getFitZoom();
    if (immediate) {
      this.x = this.targetX;
      this.y = this.targetY;
      this.zoom = this.targetZoom;
    }
  }

  public focusTankTactical(wx: number, wy: number): void {
    this.manualOverride = false;
    const zoom = this.getTacticalZoom();
    this.userZoomOffset = zoom / this.getFitZoom();
    this.setClampedTarget(wx, wy, zoom);
  }

  public focusPoint(wx: number, wy: number, zoomMultiplier = 1.25): void {
    if (this.mode === 'overview' || this.manualOverride) return;
    const zoom = Math.max(this.getTacticalZoom(), this.getFitZoom() * zoomMultiplier);
    this.setClampedTarget(wx, wy, zoom);
  }

  private clampCenter(wx: number, wy: number, zoom: number): { x: number; y: number } {
    const halfViewW = this.viewportWidth / (2 * zoom);
    const halfViewH = (this.viewportHeight - 110) / (2 * zoom);
    const x =
      halfViewW >= this.worldWidth / 2
        ? this.worldWidth / 2
        : Math.max(halfViewW, Math.min(this.worldWidth - halfViewW, wx));
    const y =
      halfViewH >= this.worldHeight / 2
        ? this.worldHeight / 2
        : Math.max(halfViewH, Math.min(this.worldHeight - halfViewH, wy));
    return { x, y };
  }

  private setClampedTarget(wx: number, wy: number, zoom: number): void {
    const clampedZoom = Math.max(this.getFitZoom(), zoom);
    const pos = this.clampCenter(wx, wy, clampedZoom);
    this.targetX = pos.x;
    this.targetY = pos.y;
    this.targetZoom = clampedZoom;
  }

  public followProjectile(wx: number, wy: number): void {
    if (this.mode === 'overview' || this.manualOverride) return;
    const zoom = Math.max(this.getFitZoom(), this.zoom);
    this.setClampedTarget(wx, wy, zoom);
  }

  public panByScreenDelta(dx: number, dy: number): void {
    this.manualOverride = true;
    const nextX = this.targetX - dx / this.zoom;
    const nextY = this.targetY - dy / this.zoom;
    const clamped = this.clampCenter(nextX, nextY, this.zoom);
    this.targetX = clamped.x;
    this.targetY = clamped.y;
    this.x = clamped.x;
    this.y = clamped.y;
  }

  public zoomByFactor(factor: number): void {
    this.manualOverride = true;
    // Never allow zooming out smaller than the full map fit (min = 1.0)
    this.userZoomOffset = Math.max(
      1.0,
      Math.min(4.5, this.userZoomOffset * factor)
    );
    const nextZoom = this.getFitZoom() * this.userZoomOffset;
    this.setClampedTarget(this.targetX, this.targetY, nextZoom);
  }

  public addShake(amount: number): void {
    this.shakeIntensity = Math.min(24, this.shakeIntensity + amount);
  }

  public update(dt: number): void {
    const minZoom = this.getFitZoom();
    if (this.mode === 'overview' && !this.manualOverride) {
      this.targetX = this.worldWidth / 2;
      this.targetY = this.worldHeight / 2;
      this.targetZoom = minZoom;
    } else if (this.targetZoom < minZoom) {
      this.targetZoom = minZoom;
    }

    const lerp = Math.min(1, dt * 4.5);
    this.x += (this.targetX - this.x) * lerp;
    this.y += (this.targetY - this.y) * lerp;
    this.zoom = Math.max(minZoom, this.zoom + (this.targetZoom - this.zoom) * lerp);

    const clamped = this.clampCenter(this.x, this.y, this.zoom);
    this.x = clamped.x;
    this.y = clamped.y;

    if (this.shakeIntensity > 0.05) {
      this.shakeIntensity *= Math.pow(0.02, dt);
    } else {
      this.shakeIntensity = 0;
    }
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: (wx - this.x) * this.zoom + this.viewportWidth / 2,
      y: (wy - this.y) * this.zoom + this.getScreenCenterY(),
    };
  }

  public applyTransform(ctx: CanvasRenderingContext2D): void {
    const shakeX =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const shakeY =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    ctx.translate(
      this.viewportWidth / 2 + shakeX,
      this.getScreenCenterY() + shakeY
    );
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
