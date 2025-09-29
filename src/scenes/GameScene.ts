import Phaser from "phaser";
import { screenSize, gameplayConfig } from "../gameConfig.json";

export default class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private enemies!: Phaser.Physics.Arcade.Group;
  private bullets!: Phaser.Physics.Arcade.Group;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceBar!: Phaser.Input.Keyboard.Key;
  private lastFired: number = 0;
  private score: number = 0;
  private lives: number = gameplayConfig.playerLives.value;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private enemyDirection: number = 1; // 1 for right, -1 for left
  private backgroundMusic!: Phaser.Sound.BaseSound;
  private gameOver: boolean = false;
  private enemyRowCount: number = 4;
  private enemyColCount: number = 8;

  constructor() {
    super({ key: "GameScene" });
  }

  create(): void {
    // Create background
    this.createBackground();
    
    // Create player
    this.createPlayer();
    
    // Create enemy formation
    this.createEnemies();
    
    // Create bullet group
    this.createBullets();
    
    // Setup physics collisions
    this.setupCollisions();
    
    // Create UI
    this.createUI();
    
    // Setup input controls
    this.setupControls();
    
    // Play background music
    this.playBackgroundMusic();
  }

  private createBackground(): void {
    const screenWidth = screenSize.width.value;
    const screenHeight = screenSize.height.value;
    
    // Create background and scale to fill screen
    const background = this.add.image(screenWidth / 2, screenHeight / 2, "space_background");
    const scaleX = screenWidth / background.width;
    const scaleY = screenHeight / background.height;
    const scale = Math.max(scaleX, scaleY);
    background.setScale(scale);
  }

  private createPlayer(): void {
    const screenWidth = screenSize.width.value;
    const screenHeight = screenSize.height.value;
    
    // Create player sprite at bottom center
    this.player = this.physics.add.sprite(screenWidth / 2, screenHeight - 80, "buttplug_hero");
    
    // Scale player to appropriate size (about 40 pixels tall)
    const playerScale = 40 / this.player.height;
    this.player.setScale(playerScale);
    
    // Set player physics
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(this.player.width * 0.8, this.player.height * 0.8);
  }

  private createEnemies(): void {
    // Create enemy group
    this.enemies = this.physics.add.group();
    
    const screenWidth = screenSize.width.value;
    const enemyScale = 60 / 500; // Scale enemy butts to 60 pixels tall (much bigger)
    const enemySpacingX = 100;
    const enemySpacingY = 80;
    const startX = (screenWidth - (this.enemyColCount - 1) * enemySpacingX) / 2;
    const startY = 100;
    
    // Create enemy formation
    for (let row = 0; row < this.enemyRowCount; row++) {
      for (let col = 0; col < this.enemyColCount; col++) {
        const enemy = this.physics.add.sprite(
          startX + col * enemySpacingX,
          startY + row * enemySpacingY,
          "enemy_butt"
        );
        
        enemy.setScale(enemyScale);
        enemy.body.setSize(enemy.width * 0.6, enemy.height * 0.6);
        this.enemies.add(enemy);
      }
    }
  }

  private createBullets(): void {
    // Create bullet group
    this.bullets = this.physics.add.group();
  }

  private setupCollisions(): void {
    // Bullet hits enemy
    this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => {
      this.hitEnemy(bullet as Phaser.Physics.Arcade.Sprite, enemy as Phaser.Physics.Arcade.Sprite);
    });
    
    // Enemy reaches player level (game over condition)
    this.physics.add.overlap(this.player, this.enemies, () => {
      this.loseLife();
    });
  }

  private createUI(): void {
    // Score text
    this.scoreText = this.add.text(20, 20, `Score: ${this.score}`, {
      fontFamily: 'RetroPixel, monospace',
      fontSize: '24px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    });
    
    // Lives text
    this.livesText = this.add.text(20, 60, `Lives: ${this.lives}`, {
      fontFamily: 'RetroPixel, monospace',
      fontSize: '24px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    });
  }

  private setupControls(): void {
    // Create cursor keys for movement
    this.cursors = this.input.keyboard!.createCursorKeys();
    
    // Create space bar for shooting
    this.spaceBar = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  private playBackgroundMusic(): void {
    this.backgroundMusic = this.sound.add("retro_space_theme", {
      volume: 0.6,
      loop: true
    });
    this.backgroundMusic.play();
  }

  private shoot(): void {
    const currentTime = this.time.now;
    if (currentTime - this.lastFired < gameplayConfig.fireRate.value) {
      return; // Still on cooldown
    }
    
    this.lastFired = currentTime;
    
    // Create bullet at player position
    const bullet = this.physics.add.sprite(this.player.x, this.player.y - 30, "buttplug_hero");
    
    // Scale bullet to be smaller than player
    const bulletScale = 20 / bullet.height; // Made bullets slightly bigger too
    bullet.setScale(bulletScale);
    
    // Add bullet to group first
    this.bullets.add(bullet);
    
    // Set bullet physics after adding to group
    bullet.body.setSize(bullet.width * 0.6, bullet.height * 0.6);
    bullet.setVelocityY(-gameplayConfig.bulletSpeed.value);
    
    // Play fart shoot sound
    this.sound.play("fart_shoot_sound", { volume: 0.4 });
    
    // Remove bullet when it goes off screen
    bullet.setData('cleanup', this.time.delayedCall(2000, () => {
      if (bullet && bullet.active) {
        bullet.destroy();
      }
    }));
  }

  private hitEnemy(bullet: Phaser.Physics.Arcade.Sprite, enemy: Phaser.Physics.Arcade.Sprite): void {
    // Clean up bullet cleanup timer
    const cleanupTimer = bullet.getData('cleanup');
    if (cleanupTimer) {
      cleanupTimer.destroy();
    }
    
    // Destroy bullet and enemy
    bullet.destroy();
    enemy.destroy();
    
    // Update score
    this.score += gameplayConfig.scorePerHit.value;
    this.scoreText.setText(`Score: ${this.score}`);
    
    // Play hit sound
    this.sound.play("enemy_hit_sound", { volume: 0.3 });
    
    // Check if all enemies are defeated
    if (this.enemies.children.size === 0) {
      this.winLevel();
    } else {
      // Speed up remaining enemies
      this.increaseEnemySpeed();
    }
  }

  private increaseEnemySpeed(): void {
    // Increase enemy movement speed as their numbers decrease
    const remainingEnemies = this.enemies.children.size;
    const totalEnemies = this.enemyRowCount * this.enemyColCount;
    const speedMultiplier = 1 + (totalEnemies - remainingEnemies) / totalEnemies * 0.5; // Reduced speed increase
    
    this.enemies.children.entries.forEach((enemy) => {
      const sprite = enemy as Phaser.Physics.Arcade.Sprite;
      if (sprite.active && sprite.body) {
        const newSpeed = gameplayConfig.enemySpeed.value * speedMultiplier * this.enemyDirection;
        (sprite.body as Phaser.Physics.Arcade.Body).setVelocityX(newSpeed);
      }
    });
  }

  private loseLife(): void {
    if (this.gameOver) return;
    
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
    if (this.lives <= 0) {
      this.gameOverSequence();
    } else {
      // Reset player position and give brief invincibility
      this.player.setPosition(screenSize.width.value / 2, screenSize.height.value - 80);
      this.player.setTint(0xff0000);
      this.time.delayedCall(1000, () => {
        if (this.player && this.player.active) {
          this.player.clearTint();
        }
      });
    }
  }

  private gameOverSequence(): void {
    this.gameOver = true;
    
    // Stop background music
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }
    
    // Play game over sound
    this.sound.play("game_over_sound", { volume: 0.5 });
    
    // Show game over screen
    this.scene.launch("GameOverUIScene", { 
      currentLevelKey: this.scene.key
    });
  }

  private winLevel(): void {
    // Stop background music
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }
    
    // Show victory screen
    this.scene.launch("VictoryUIScene", { 
      currentLevelKey: this.scene.key
    });
  }

  update(): void {
    if (this.gameOver) return;
    
    // Handle player movement
    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-gameplayConfig.playerSpeed.value);
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(gameplayConfig.playerSpeed.value);
    } else {
      this.player.setVelocityX(0);
    }
    
    // Handle shooting
    if (this.spaceBar.isDown) {
      this.shoot();
    }
    
    // Update enemy movement
    this.updateEnemyMovement();
    
    // Clean up bullets that went off screen
    this.bullets.children.entries.forEach((bullet) => {
      const bulletSprite = bullet as Phaser.Physics.Arcade.Sprite;
      if (bulletSprite.y < 0) {
        const cleanupTimer = bulletSprite.getData('cleanup');
        if (cleanupTimer) {
          cleanupTimer.destroy();
        }
        bulletSprite.destroy();
      }
    });
    
    // Check if enemies reached the bottom
    this.enemies.children.entries.forEach((enemy) => {
      const enemySprite = enemy as Phaser.Physics.Arcade.Sprite;
      if (enemySprite.y > screenSize.height.value - 120) {
        this.loseLife();
      }
    });
  }

  private updateEnemyMovement(): void {
    if (this.enemies.children.size === 0) return;
    
    let shouldChangeDirection = false;
    const screenWidth = screenSize.width.value;
    
    // Check if any enemy hits the screen edge
    this.enemies.children.entries.forEach((enemy) => {
      const enemySprite = enemy as Phaser.Physics.Arcade.Sprite;
      if ((enemySprite.x <= 50 && this.enemyDirection === -1) || 
          (enemySprite.x >= screenWidth - 50 && this.enemyDirection === 1)) {
        shouldChangeDirection = true;
      }
    });
    
    if (shouldChangeDirection) {
      // Change direction and move down
      this.enemyDirection *= -1;
      this.enemies.children.entries.forEach((enemy) => {
        const enemySprite = enemy as Phaser.Physics.Arcade.Sprite;
        enemySprite.y += gameplayConfig.enemyDropSpeed.value;
        (enemySprite.body as Phaser.Physics.Arcade.Body).setVelocityX(gameplayConfig.enemySpeed.value * this.enemyDirection);
      });
    } else {
      // Continue moving horizontally
      this.enemies.children.entries.forEach((enemy) => {
        const enemySprite = enemy as Phaser.Physics.Arcade.Sprite;
        (enemySprite.body as Phaser.Physics.Arcade.Body).setVelocityX(gameplayConfig.enemySpeed.value * this.enemyDirection);
      });
    }
  }
}