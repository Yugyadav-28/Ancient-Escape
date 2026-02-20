import * as THREE from 'three';

export class Player {
    constructor(scene, input) {
        this.scene = scene;
        this.input = input;

        this.group = new THREE.Group();

        // Colors from image
        const colors = {
            suit: 0x4a90e2,
            skin: 0xffdbac,
            hair: 0x7b3f00,
            orange: 0xffa500,
            white: 0xffffff,
            blue: 0x1e90ff
        };

        // 1. Body (Tracksuit)
        const bodyGeo = new THREE.BoxGeometry(0.8, 1, 0.5);
        const bodyMat = new THREE.MeshStandardMaterial({ color: colors.suit });
        this.body = new THREE.Mesh(bodyGeo, bodyMat);
        this.body.position.y = 1.3;
        this.group.add(this.body);

        // Lightning Bolt (simplified as a small orange box for now)
        const boltGeo = new THREE.BoxGeometry(0.2, 0.3, 0.1);
        const boltMat = new THREE.MeshStandardMaterial({ color: colors.orange });
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(0, 1.4, 0.26);
        this.group.add(bolt);

        // 2. Head
        const headGeo = new THREE.BoxGeometry(0.7, 0.7, 0.6);
        const headMat = new THREE.MeshStandardMaterial({ color: colors.skin });
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.y = 2.1;
        this.group.add(this.head);

        // 3. Hair (Spiky)
        const hairGroup = new THREE.Group();
        const hairBaseGeo = new THREE.BoxGeometry(0.75, 0.3, 0.65);
        const hairMat = new THREE.MeshStandardMaterial({ color: colors.hair });
        const hairBase = new THREE.Mesh(hairBaseGeo, hairMat);
        hairBase.position.y = 2.4;
        hairGroup.add(hairBase);

        // Add some "spikes"
        for (let i = 0; i < 5; i++) {
            const spikeGeo = new THREE.ConeGeometry(0.15, 0.4, 4);
            const spike = new THREE.Mesh(spikeGeo, hairMat);
            spike.position.set((Math.random() - 0.5) * 0.6, 2.5 + Math.random() * 0.2, (Math.random() - 0.5) * 0.4);
            spike.rotation.x = (Math.random() - 0.5);
            hairGroup.add(spike);
        }
        this.group.add(hairGroup);

        // 4. Eyes
        const eyeGeo = new THREE.PlaneGeometry(0.15, 0.15);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.15, 2.15, 0.31);
        this.group.add(leftEye);

        const rightEye = leftEye.clone();
        rightEye.position.x = 0.15;
        this.group.add(rightEye);

        // 5. Legs
        const legGeo = new THREE.BoxGeometry(0.3, 0.8, 0.3);
        const legMat = new THREE.MeshStandardMaterial({ color: colors.suit });

        this.leftLeg = new THREE.Mesh(legGeo, legMat);
        this.leftLeg.position.set(-0.2, 0.6, 0);
        this.group.add(this.leftLeg);

        this.rightLeg = this.leftLeg.clone();
        this.rightLeg.position.x = 0.2;
        this.group.add(this.rightLeg);

        // 6. Arms
        const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
        const armMat = new THREE.MeshStandardMaterial({ color: colors.suit });

        this.leftArm = new THREE.Mesh(armGeo, armMat);
        this.leftArm.position.set(-0.5, 1.4, 0);
        this.group.add(this.leftArm);

        this.rightArm = this.leftArm.clone();
        this.rightArm.position.x = 0.5;
        this.group.add(this.rightArm);

        this.mesh = this.group; // Link group to mesh for existing update logic
        this.mesh.scale.set(1.5, 1.5, 1.5);
        this.mesh.traverse(n => {
            if (n.isMesh) {
                n.castShadow = true;
                n.receiveShadow = true;
            }
        });
        this.scene.add(this.mesh);

        // Movement state
        this.lane = 0; // -1, 0, 1
        this.laneWidth = 3.5;
        this.targetX = 0;

        this.isJumping = false;
        this.jumpVelocity = 0;
        this.gravity = -35;
        this.jumpForce = 15;

        this.isSliding = false;
        this.slideTimer = 0;
        this.slideDuration = 0.8; // seconds

        this.speed = 25; // Initial running speed
        this.maxSpeed = 45;

        // Input throttling
        this.lastLaneChange = 0;
        this.laneChangeCooldown = 150; // ms

        // Face the direction of travel (away from camera)
        this.mesh.rotation.y = Math.PI;

        this.reset();
    }

    reset() {
        this.lane = 0;
        this.targetX = 0;
        this.mesh.position.set(0, 0, 0); // Start at ground
        this.isJumping = false;
        this.isSliding = false;
        this.jumpVelocity = 0;
        this.speed = 25;
    }

    update(deltaTime) {
        // Increase speed over time
        if (this.speed < this.maxSpeed) {
            this.speed += deltaTime * 0.2;
        }

        const now = Date.now();

        // Lane Switching
        if (now - this.lastLaneChange > this.laneChangeCooldown) {
            if (this.input.left && this.lane > -1) {
                this.lane--;
                this.lastLaneChange = now;
            } else if (this.input.right && this.lane < 1) {
                this.lane++;
                this.lastLaneChange = now;
            }
        }

        this.targetX = this.lane * this.laneWidth;
        this.mesh.position.x = THREE.MathUtils.lerp(this.mesh.position.x, this.targetX, 0.15);

        // Jumping
        if (this.input.jump && !this.isJumping && !this.isSliding) {
            this.isJumping = true;
            this.jumpVelocity = this.jumpForce;
        }

        if (this.isJumping) {
            this.mesh.position.y += this.jumpVelocity * deltaTime;
            this.jumpVelocity += this.gravity * deltaTime;

            if (this.mesh.position.y <= 0) {
                this.mesh.position.y = 0;
                this.isJumping = false;
                this.jumpVelocity = 0;
            }
        }

        // Sliding
        if (this.input.slide && !this.isJumping && !this.isSliding) {
            this.isSliding = true;
            this.slideTimer = this.slideDuration;
        }

        if (this.isSliding) {
            this.slideTimer -= deltaTime;
            if (this.slideTimer <= 0) {
                this.isSliding = false;
                this.mesh.scale.y = 1.5; // Reset scale
            } else {
                // Visual feedback for sliding
                this.mesh.scale.y = 0.7; // Squash the whole character
            }
        } else if (!this.isJumping) {
            this.mesh.scale.y = 1.5;
        }

        // Tilt based on movement
        const tilt = (this.targetX - this.mesh.position.x) * 0.1;
        this.mesh.rotation.z = -tilt;
        // Keep the 180 rotation and add tilt
        this.mesh.rotation.y = Math.PI + tilt * 0.5;

        // Run/Slide Animation
        const runCycle = Date.now() * 0.01 * (this.speed / 20);
        const swing = Math.sin(runCycle) * 0.5;

        if (this.isSliding) {
            // Static slide pose
            this.leftLeg.rotation.x = -Math.PI / 2;
            this.rightLeg.rotation.x = -Math.PI / 2;
            this.leftArm.rotation.x = Math.PI / 3;
            this.rightArm.rotation.x = Math.PI / 3;
        } else {
            this.leftLeg.rotation.x = swing;
            this.rightLeg.rotation.x = -swing;
            this.leftArm.rotation.x = -swing;
            this.rightArm.rotation.x = swing;
        }
    }

    get hitbox() {
        const h = this.isSliding ? 0.8 : 2.8;
        const w = 1.0;

        return new THREE.Box3(
            new THREE.Vector3(this.mesh.position.x - w / 2, this.mesh.position.y, this.mesh.position.z - 0.5),
            new THREE.Vector3(this.mesh.position.x + w / 2, this.mesh.position.y + h, this.mesh.position.z + 0.5)
        );
    }
}
