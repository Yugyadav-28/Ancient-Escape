import * as THREE from 'three';

export class World {
    constructor(scene) {
        this.scene = scene;
        this.chunks = [];
        this.chunkSize = 30;
        this.numChunks = 10;

        this.obstacles = [];
        this.coins = [];

        this.laneWidth = 3.5;
        this.lanes = [-3.5, 0, 3.5];

        this.init();
    }

    init() {
        // Create initial path chunks
        for (let i = 0; i < this.numChunks; i++) {
            this.createChunk(i * -this.chunkSize);
        }
    }

    createChunk(zPos) {
        const group = new THREE.Group();
        group.position.z = zPos;

        // Helper to mark static pieces
        const markStatic = (m) => { m.userData.isStatic = true; return m; };

        // 1. Path geometry (Wooden/Tan style)
        const pathGeo = new THREE.PlaneGeometry(12, this.chunkSize);
        const pathMat = new THREE.MeshStandardMaterial({
            color: 0xdeb887, // BurlyWood
            roughness: 0.9
        });
        const path = markStatic(new THREE.Mesh(pathGeo, pathMat));
        path.rotation.x = -Math.PI / 2;
        path.receiveShadow = true;
        group.add(path);

        // 2. Grassy shoulders
        const grassGeo = new THREE.PlaneGeometry(50, this.chunkSize);
        const grassMat = new THREE.MeshStandardMaterial({ color: 0x7cfc00 }); // LawnGreen
        const leftGrass = markStatic(new THREE.Mesh(grassGeo, grassMat));
        leftGrass.rotation.x = -Math.PI / 2;
        leftGrass.position.set(-31, -0.01, 0);
        leftGrass.receiveShadow = true;
        group.add(leftGrass);

        const rightGrass = markStatic(leftGrass.clone());
        rightGrass.position.x = 31;
        group.add(rightGrass);

        // 3. Side walls (Curbstones)
        const wallGeo = new THREE.BoxGeometry(0.8, 0.4, this.chunkSize);
        const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });

        const leftWall = markStatic(new THREE.Mesh(wallGeo, wallMat));
        leftWall.position.set(-6, 0.2, 0);
        leftWall.receiveShadow = true;
        group.add(leftWall);

        const rightWall = markStatic(leftWall.clone());
        rightWall.position.x = 6;
        group.add(rightWall);

        // 4. Stylized Trees on the grass
        for (let i = 0; i < 2; i++) {
            const treeX = (i === 0 ? -15 : 15) + (Math.random() - 0.5) * 5;
            const treeZ = (Math.random() - 0.5) * this.chunkSize;

            const trunk = markStatic(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3), new THREE.MeshStandardMaterial({ color: 0x8b4513 })));
            trunk.position.set(treeX, 1.5, treeZ);
            group.add(trunk);

            const foliage = markStatic(new THREE.Mesh(new THREE.SphereGeometry(2, 8, 8), new THREE.MeshStandardMaterial({ color: 0x228b22 })));
            foliage.position.set(treeX, 4, treeZ);
            group.add(foliage);
        }

        // 5. Stylized Buildings (City backdrop)
        const buildingColors = [0xadd8e6, 0xffb6c1, 0xe6e6fa];
        for (let i = 0; i < 3; i++) {
            const side = Math.random() > 0.5 ? 1 : -1;
            const bX = side * (30 + Math.random() * 20);
            const bZ = (Math.random() - 0.5) * this.chunkSize;
            const bH = 10 + Math.random() * 20;
            const bW = 6;

            const bBuilding = markStatic(new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bW), new THREE.MeshStandardMaterial({
                color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
                opacity: 0.8,
                transparent: true
            })));
            bBuilding.position.set(bX, bH / 2, bZ);
            group.add(bBuilding);
        }

        this.scene.add(group);
        this.chunks.push(group);

        if (zPos < -40) {
            this.spawnObstacles(group);
            this.spawnCoins(group);
        }
    }

    spawnObstacles(chunkGroup) {
        const count = Math.random() > 0.6 ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const lane = Math.floor(Math.random() * 3);
            const zPos = (Math.random() - 0.5) * this.chunkSize;

            const type = Math.random();
            let obs;

            if (type < 0.4) {
                // 1. Regular Gem Obstacle (Jumpable)
                const geo = new THREE.OctahedronGeometry(1.2);
                const mat = new THREE.MeshStandardMaterial({
                    color: 0xff4d4d,
                    metalness: 0.5,
                    roughness: 0.2
                });
                obs = new THREE.Mesh(geo, mat);
                obs.position.set(this.lanes[lane], 1.2, zPos);
                obs.rotation.set(Math.random(), Math.random(), Math.random());
            }
            else if (type < 0.7) {
                // 2. Tall Pillar (Un-jumpable, must dodge)
                const geo = new THREE.BoxGeometry(2, 8, 1);
                const mat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 1 });
                obs = new THREE.Mesh(geo, mat);
                obs.position.set(this.lanes[lane], 4, zPos);
            }
            else {
                // 3. Low Bar (Must Slide)
                const group = new THREE.Group();
                const barGeo = new THREE.BoxGeometry(4, 0.8, 0.5);
                const barMat = new THREE.MeshStandardMaterial({ color: 0xffa500 });
                const bar = new THREE.Mesh(barGeo, barMat);
                bar.position.y = 2.4; // Height of the actual obstacle bar
                bar.name = "collider"; // Mark this as the part to check
                group.add(bar);

                const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 0.5), barMat);
                const leftColumn = col.clone();
                leftColumn.position.set(-1.8, 3, 0);
                group.add(leftColumn);

                const rightColumn = col.clone();
                rightColumn.position.x = 1.8;
                group.add(rightColumn);

                group.position.set(this.lanes[lane], 0, zPos);
                obs = group;
            }

            obs.traverse(n => {
                if (n.isMesh) {
                    n.castShadow = true;
                    n.receiveShadow = true;
                }
            });

            chunkGroup.add(obs);
            this.obstacles.push(obs);
        }
    }

    spawnCoins(chunkGroup) {
        if (Math.random() < 0.3) return; // 30% chance of no coins

        const lane = Math.floor(Math.random() * 3);
        const count = 3 + Math.floor(Math.random() * 4);

        const geo = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16);
        const mat = new THREE.MeshStandardMaterial({ color: 0xf0c040, metalness: 1, roughness: 0.2 });

        for (let i = 0; i < count; i++) {
            const coin = new THREE.Mesh(geo, mat);
            coin.rotation.z = Math.PI / 2;
            coin.position.set(this.lanes[lane], 1, (i * 2) - (count));
            coin.castShadow = true;

            chunkGroup.add(coin);
            this.coins.push(coin);
        }
    }

    update(deltaTime, speed) {
        const moveStep = speed * deltaTime;

        this.chunks.forEach((chunk) => {
            chunk.position.z += moveStep;

            // Recycling chunks
            if (chunk.position.z > 40) {
                // Find the furthest chunk
                let maxZ = 0;
                this.chunks.forEach(c => {
                    if (c.position.z < maxZ) maxZ = c.position.z;
                });

                chunk.position.z = maxZ - this.chunkSize;

                // Clear old items from this chunk
                const toRemove = [];
                chunk.children.forEach(child => {
                    if (!child.userData.isStatic) toRemove.push(child);
                });

                toRemove.forEach(child => {
                    chunk.remove(child);
                    this.obstacles = this.obstacles.filter(o => o !== child);
                    this.coins = this.coins.filter(c => c !== child);
                });

                // Spawn new items
                this.spawnObstacles(chunk);
                this.spawnCoins(chunk);
            }
        });

        // Animate coins
        this.coins.forEach(coin => {
            coin.rotation.y += deltaTime * 2;
        });
    }

    checkCollisions(player) {
        const playerBox = player.hitbox;

        for (const obs of this.obstacles) {
            if (!obs.parent) continue;

            // Ensure world matrices are up to date for accurate bounding box
            obs.updateMatrixWorld();

            let obsBox;
            const collider = (obs.type === 'Group') ? obs.getObjectByName("collider") : obs;
            if (collider) {
                obsBox = new THREE.Box3().setFromObject(collider);
            } else {
                obsBox = new THREE.Box3().setFromObject(obs);
            }

            if (playerBox.intersectsBox(obsBox)) {
                return true;
            }
        }
        return false;
    }

    checkCoinCollection(player) {
        const playerBox = player.hitbox;
        let collected = 0;

        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            if (!coin.parent) continue;

            const coinBox = new THREE.Box3().setFromObject(coin);
            if (playerBox.intersectsBox(coinBox)) {
                coin.parent.remove(coin);
                this.coins.splice(i, 1);
                collected++;
            }
        }
        return collected;
    }

    reset() {
        // Simple way to reset: remove all and re-init
        this.chunks.forEach(c => this.scene.remove(c));
        this.chunks = [];
        this.obstacles = [];
        this.coins = [];
        this.init();
    }
}
