using UnityEngine;

namespace ProjectWild.Core
{
    public struct HandInput
    {
        public bool tracked;
        public Vector3 offset; // hand position relative to the head, rotated into world space
        public bool grip;
    }

    public enum HandMode { Free, Planted, Gripping, Swinging }

    public struct HandState
    {
        public HandMode mode;
        public Vector3 position;   // collision constrained position, drives the visible hand
        public Vector3 anchor;     // where a planted or gripping hand is held
        public Vector3 normal;
        public SurfaceInfo surface;
        public bool gripWasHeld;
        public bool initialised;
    }

    /// <summary>
    /// Arm powered locomotion. The body is a small capsule hanging under the head; planted hands
    /// are fixed points in the world, so moving a hand moves the body the opposite way.
    /// Owns no Unity objects, which keeps it deterministic and testable.
    /// </summary>
    public class LocomotionSimulator
    {
        public const float MaxStep = 1f / 90f;
        const float Skin = 0.005f;
        const int HistorySize = 64;
        const int MaxSlideIterations = 6;
        const int MaxDepenetrationPasses = 4;
        const float MaxDepenetrationPush = 0.25f;
        const float GroundSnapDistance = 0.12f;
        const float WallFriction = 0.85f;

        public readonly LocomotionSettings settings;
        readonly ICollisionWorld world;

        public Vector3 Head { get; private set; }
        public Vector3 Velocity { get; private set; }
        public bool Grounded { get; private set; }
        public bool Sliding { get; private set; }
        public HandState Left => hands[0];
        public HandState Right => hands[1];

        readonly HandState[] hands = new HandState[2];
        readonly Vector3[] lastOffset = new Vector3[2];
        float stepDt, frameDt;
        readonly Vector3[] historyMove = new Vector3[HistorySize];
        readonly float[] historyTime = new float[HistorySize];
        int historyCount, historyNext;

        const float BounceMemory = 0.3f;
        Vector3 bounceVelocity, bounceNormal;
        float bounceTime;

        SwingInfo swing;
        Vector3 swingPoint, swingVelocity, swingLastOffset;
        int swingHand = -1;
        SurfaceInfo groundSurface = SurfaceInfo.Default;
        Vector3 groundNormal = Vector3.up;

        public LocomotionSimulator(LocomotionSettings settings, ICollisionWorld world, Vector3 head)
        {
            this.settings = settings;
            this.world = world;
            Teleport(head);
        }

        public void Teleport(Vector3 head)
        {
            Head = head;
            Velocity = Vector3.zero;
            Grounded = false;
            Sliding = false;
            swingHand = -1;
            bounceTime = 0f;
            hands[0] = default;
            hands[1] = default;
            ClearHistory();
        }

        /// <summary>Lets go of everything, for example after turning.</summary>
        public void ReleaseContacts()
        {
            for (int i = 0; i < 2; i++) { hands[i].mode = HandMode.Free; hands[i].initialised = false; }
            swingHand = -1;
            bounceTime = 0f;
            ClearHistory();
        }

        public void RotateVelocity(Quaternion rotation) => Velocity = rotation * Velocity;

        public void Launch(Vector3 velocity)
        {
            if (!settings.launchPads) return;
            ReleaseContacts();
            Velocity = Vector3.ClampMagnitude(velocity, settings.terminalSpeed);
            Grounded = false;
        }

        public bool ButtonJump()
        {
            if (!settings.buttonJump || !Grounded) return false;
            Velocity = new Vector3(Velocity.x, settings.buttonJumpSpeed, Velocity.z);
            Grounded = false;
            return true;
        }

        /// <param name="headMove">Physical head movement since the last step (room scale).</param>
        public void Step(float dt, Vector3 headMove, HandInput left, HandInput right)
        {
            if (dt <= 0f) return;
            dt = Mathf.Min(dt, 0.1f);
            int steps = Mathf.CeilToInt(dt / MaxStep - 0.001f);
            if (steps < 1) steps = 1;
            float h = dt / steps;
            frameDt = dt;
            Vector3 part = headMove / steps;
            for (int i = 0; i < steps; i++) SubStep(h, part, left, right);
        }

        void SubStep(float dt, Vector3 headMove, HandInput left, HandInput right)
        {
            stepDt = dt;
            Head = MoveBody(Head, headMove, out _);

            bool wasSupported = Supported;
            UpdateHand(0, left);
            UpdateHand(1, right);

            bounceTime -= dt;
            if (swingHand >= 0) { StepSwing(dt, swingHand == 0 ? left : right); return; }

            // What do the planted hands ask of the body?
            Vector3 wanted = Vector3.zero;
            int count = 0, grips = 0;
            for (int i = 0; i < 2; i++)
                if (hands[i].mode == HandMode.Gripping) grips++;
            bool floorContact = false;
            for (int i = 0; i < 2; i++)
            {
                HandInput input = i == 0 ? left : right;
                HandState hand = hands[i];
                if (hand.mode == HandMode.Free) continue;
                if (grips > 0 && hand.mode != HandMode.Gripping) continue; // a grip wins over a push
                Vector3 delta = hand.anchor - (Head + Clamp(input.offset));
                if (hand.mode == HandMode.Planted)
                {
                    // Sensitivity above or below 1 lets the planted point drift with the hand,
                    // otherwise the body would simply converge on the 1:1 position.
                    hands[i].anchor -= delta * (1f - settings.sensitivity);
                    delta *= settings.sensitivity;
                    if (IsWalkable(hand.normal)) floorContact = true;
                }
                wanted += delta;
                count++;
            }

            if (count > 0)
            {
                wanted /= count;
                Vector3 gravityMove = Vector3.zero;
                if (grips == 0 && !floorContact)
                    gravityMove = Vector3.down * (settings.gravity * settings.wallHoldGravity * dt * dt * 4f);
                Vector3 move = Vector3.ClampMagnitude(wanted, settings.maxSpeed * dt) + gravityMove;
                Vector3 before = Head;
                Head = MoveBody(Head, move, out _);
                Vector3 moved = Head - before;
                Record(moved, dt);
                Velocity = moved / dt;
                Grounded = ProbeGround();
                Sliding = false;
                return;
            }

            if (wasSupported) ApplyRelease();
            StepFree(dt, headMove);
        }

        bool Supported => hands[0].mode != HandMode.Free || hands[1].mode != HandMode.Free;

        void UpdateHand(int i, HandInput input)
        {
            HandState hand = hands[i];
            // Tracking glitches and reacquisition must not drag the body: drop the hand and start again.
            // Use frameDt here because the hand input is the same across all sub-steps within one frame.
            bool jumped = hand.initialised && (input.offset - lastOffset[i]).magnitude > settings.maxHandSpeed * frameDt + 0.15f;
            lastOffset[i] = input.offset;
            if (jumped)
            {
                hand.mode = HandMode.Free;
                hand.initialised = false;
                if (swingHand == i) ReleaseSwing();
            }

            if (!input.tracked)
            {
                hand.mode = HandMode.Free;
                hand.initialised = false;
                if (swingHand == i) ReleaseSwing();
                hands[i] = hand;
                return;
            }

            Vector3 target = Head + Clamp(input.offset);
            if (!hand.initialised)
            {
                // Sweep out from the head so a hand never appears on the far side of a wall.
                hand.position = Sweep(Head, target, out _, out _);
                hand.initialised = true;
            }

            bool gripPressed = input.grip && !hand.gripWasHeld;
            hand.gripWasHeld = input.grip;

            if (!input.grip && hand.mode == HandMode.Gripping) hand.mode = HandMode.Free;
            if (!input.grip && swingHand == i) { ReleaseSwing(); hand.mode = HandMode.Free; }

            if (hand.mode == HandMode.Swinging) { hands[i] = hand; return; }

            if (hand.mode == HandMode.Gripping)
            {
                if ((hand.anchor - target).magnitude > settings.unstickDistance) hand.mode = HandMode.Free;
                else { hand.position = hand.anchor; hands[i] = hand; return; }
            }

            if (gripPressed)
            {
                if (settings.swinging && swingHand < 0 && world.FindSwing(target, settings.grabReach, out SwingInfo s))
                {
                    swing = s;
                    swingHand = i;
                    Vector3 rope = target - s.pivot;
                    swingPoint = s.pivot + rope.normalized * Mathf.Max(0.3f, Mathf.Min(rope.magnitude, s.length));
                    swing.length = (swingPoint - s.pivot).magnitude;
                    swingVelocity = Velocity;
                    swingLastOffset = input.offset;
                    hand.mode = HandMode.Swinging;
                    hand.position = hand.anchor = swingPoint;
                    hands[i] = hand;
                    return;
                }
                if (settings.climbing && world.FindGrip(target, settings.grabReach, out CastHit grip))
                {
                    hand.mode = HandMode.Gripping;
                    hand.anchor = hand.position = target;
                    hand.normal = grip.normal;
                    hand.surface = grip.surface;
                    Velocity = Vector3.zero;
                    ClearHistory();
                    hands[i] = hand;
                    return;
                }
            }

            if (hand.mode == HandMode.Planted)
            {
                float away = Vector3.Dot(target - hand.anchor, hand.normal);
                // Lifting the hand off the surface, or dragging too far, releases it.
                if (away > Skin || (hand.anchor - target).magnitude > settings.unstickDistance)
                {
                    hand.mode = HandMode.Free;
                    hand.position = Sweep(hand.anchor + hand.normal * Skin, target, out _, out _);
                }
                hands[i] = hand;
                return;
            }

            Vector3 from = hand.position;
            Vector3 reached = Sweep(from, target, out bool touched, out CastHit hit);
            hand.position = reached;
            if (touched && settings.armLocomotion)
            {
                hand.normal = hit.normal;
                hand.surface = hit.surface;
                bool slippery = hit.surface.kind == SurfaceKind.Slide || hit.surface.kind == SurfaceKind.NoGrip;
                if (!slippery)
                {
                    TryBounce(hit);
                    hand.mode = HandMode.Planted;
                    hand.anchor = reached;
                }
                else
                {
                    // Slide the hand along the surface; it gives no traction.
                    Vector3 rest = Vector3.ProjectOnPlane(target - reached, hit.normal);
                    hand.position = Sweep(reached, reached + rest, out _, out _);
                }
            }
            hands[i] = hand;
        }

        /// <summary>A fast airborne hand strike reflects the approach speed, capped so it stays predictable.</summary>
        void TryBounce(CastHit hit)
        {
            if (!settings.wallBounce || Grounded || Supported || IsWalkable(hit.normal)) return;
            float into = -Vector3.Dot(Velocity, hit.normal);
            if (into < settings.minBounceSpeed) return;
            float multiplier = hit.surface.kind == SurfaceKind.Bouncy ? hit.surface.bounceMultiplier : 1f;
            float outSpeed = Mathf.Min(into * settings.bounceStrength * multiplier, settings.maxBounceSpeed);
            // Held until the hand leaves the wall, so a slightly long touch still bounces.
            bounceVelocity = Vector3.ProjectOnPlane(Velocity, hit.normal) + hit.normal * outSpeed;
            bounceNormal = hit.normal;
            bounceTime = BounceMemory;
        }

        void StepFree(float dt, Vector3 headMove)
        {
            if (settings.physicalJump && Grounded && headMove.y / dt > settings.physicalJumpThreshold)
                Velocity = new Vector3(Velocity.x, Mathf.Max(Velocity.y, headMove.y / dt * settings.physicalJumpBoost), Velocity.z);

            Vector3 v = Velocity;
            v.y = Mathf.Max(v.y - settings.gravity * dt, -settings.terminalSpeed);
            Sliding = false;
            if (Grounded && v.y <= 0f)
            {
                if (settings.sliding && groundSurface.kind == SurfaceKind.Slide)
                {
                    Sliding = true;
                    v = Vector3.ProjectOnPlane(v, groundNormal) * Mathf.Exp(-settings.slideDrag * dt);
                }
                else
                {
                    float keep = Mathf.Exp(-settings.groundFriction * dt);
                    v.x *= keep;
                    v.z *= keep;
                    v.y = Mathf.Max(v.y, -0.5f);
                }
            }
            else v *= Mathf.Exp(-settings.airDrag * dt);

            Vector3 before = Head;
            Head = MoveBody(Head, v * dt, out Vector3 blocked);
            if (blocked != Vector3.zero)
            {
                float into = -Vector3.Dot(v, blocked);
                if (into > 0f) v += blocked * into;
                // Friction along walls (not floors) so the player doesn't ride them at full speed.
                if (!IsWalkable(blocked))
                    v = Vector3.Lerp(v, Vector3.ProjectOnPlane(v, blocked), 1f - WallFriction);
            }
            // Clamp velocity to what actually happened, preventing explosion from collision resolution.
            Vector3 actualMove = Head - before;
            float actualSpeed = actualMove.magnitude / dt;
            if (actualSpeed > settings.terminalSpeed)
            {
                Head = before + actualMove.normalized * (settings.terminalSpeed * dt);
                v = Vector3.ClampMagnitude(v, settings.terminalSpeed);
            }
            Velocity = v;

            // Ground snapping: if we were grounded and moving downhill, snap to the floor
            // so the player doesn't bounce off every small bump.
            bool wasGrounded = Grounded;
            Grounded = v.y <= 0.5f && ProbeGround();
            if (!Grounded && wasGrounded && v.y <= 0f && v.y > -2f)
            {
                Vector3 drop = Vector3.down * settings.bodyDrop;
                if (world.Cast(Head, Head + drop, settings.bodyRadius * 0.95f, Vector3.down,
                        GroundSnapDistance, out CastHit snapHit) && IsWalkable(snapHit.normal))
                {
                    Head += Vector3.down * Mathf.Max(0f, snapHit.distance - Skin);
                    Grounded = true;
                    groundSurface = snapHit.surface;
                    groundNormal = snapHit.normal;
                    if (v.y < 0f) v.y = 0f;
                    Velocity = v;
                }
            }
            Record(Head - before, dt);
        }

        void StepSwing(float dt, HandInput input)
        {
            Vector3 pump = (input.offset - swingLastOffset) * -settings.swingPump;
            swingLastOffset = input.offset;
            Vector3 radial = (swingPoint - swing.pivot).normalized;
            swingVelocity += Vector3.down * (settings.gravity * dt) + Vector3.ProjectOnPlane(pump, radial);
            swingVelocity *= Mathf.Exp(-settings.swingDrag * dt);
            swingVelocity = Vector3.ClampMagnitude(swingVelocity, settings.maxSpeed);

            Vector3 next = swing.pivot + (swingPoint + swingVelocity * dt - swing.pivot).normalized * swing.length;
            Vector3 wantedHead = next - Clamp(input.offset);
            Vector3 before = Head;
            Head = MoveBody(Head, wantedHead - Head, out Vector3 blocked);
            if (blocked != Vector3.zero)
            {
                // Damp rather than zero so small collisions don't freeze the swing.
                float into = -Vector3.Dot(swingVelocity, blocked);
                if (into > 0f) swingVelocity += blocked * into;
                swingVelocity *= 0.5f;
                next = Head + Clamp(input.offset);
                next = swing.pivot + (next - swing.pivot).normalized * swing.length;
            }
            else swingVelocity = Vector3.ProjectOnPlane((next - swingPoint) / dt, (next - swing.pivot).normalized);
            swingPoint = next;
            hands[swingHand].position = hands[swingHand].anchor = swingPoint;
            Velocity = (Head - before) / dt;
            Grounded = false;
            Sliding = false;
        }

        void ReleaseSwing()
        {
            Velocity = Vector3.ClampMagnitude(swingVelocity * settings.swingReleaseMultiplier, settings.maxSpeed);
            swingHand = -1;
            ClearHistory();
        }

        void ApplyRelease()
        {
            Vector3 sum = Vector3.zero;
            float time = 0f;
            for (int i = 1; i <= historyCount && time < settings.velocityWindow; i++)
            {
                int index = (historyNext - i + HistorySize) % HistorySize;
                sum += historyMove[index];
                time += historyTime[index];
            }
            if (time <= 0f && bounceTime <= 0f) return;
            Vector3 v = time > 0f ? sum / time * settings.releaseMultiplier : Vector3.zero;
            if (bounceTime > 0f && Vector3.Dot(v, bounceNormal) < Vector3.Dot(bounceVelocity, bounceNormal))
                v = bounceVelocity;
            bounceTime = 0f;
            Velocity = Vector3.ClampMagnitude(v, settings.maxReleaseSpeed);
            if (Velocity.y > 0.5f) Grounded = false;
            ClearHistory();
        }

        void Record(Vector3 move, float dt)
        {
            historyMove[historyNext] = move;
            historyTime[historyNext] = dt;
            historyNext = (historyNext + 1) % HistorySize;
            if (historyCount < HistorySize) historyCount++;
        }

        void ClearHistory() { historyCount = 0; historyNext = 0; }

        bool IsWalkable(Vector3 normal) => normal.y >= Mathf.Cos(settings.walkableSlope * Mathf.Deg2Rad);

        Vector3 Clamp(Vector3 offset) => Vector3.ClampMagnitude(offset, settings.maxArmLength);

        Vector3 Sweep(Vector3 from, Vector3 to, out bool touched, out CastHit hit)
        {
            touched = false;
            hit = default;
            if (world.Depenetrate(from, from, settings.handRadius, out Vector3 push))
                from += push;
            Vector3 delta = to - from;
            float distance = delta.magnitude;
            if (distance < 1e-6f) return from;
            Vector3 dir = delta / distance;
            if (!world.Cast(from, from, settings.handRadius, dir, distance + Skin, out hit)) return to;
            touched = true;
            return from + dir * Mathf.Max(0f, hit.distance - Skin);
        }

        /// <summary>Collide and slide for the body capsule. Iterates enough to handle corners and thin walls.</summary>
        Vector3 MoveBody(Vector3 head, Vector3 delta, out Vector3 blockedNormal)
        {
            blockedNormal = Vector3.zero;
            Vector3 drop = Vector3.down * settings.bodyDrop;
            float radius = settings.bodyRadius;
            Vector3 firstNormal = Vector3.zero;
            for (int i = 0; i < MaxSlideIterations; i++)
            {
                float distance = delta.magnitude;
                if (distance < 1e-6f) break;
                Vector3 dir = delta / distance;
                if (!world.Cast(head, head + drop, radius, dir, distance + Skin, out CastHit hit))
                {
                    head += delta;
                    break;
                }
                float travel = Mathf.Max(0f, hit.distance - Skin);
                head += dir * Mathf.Min(travel, distance);
                Vector3 remainder = dir * Mathf.Max(0f, distance - travel);
                // On the second blocked normal, crease: project onto the line where the two planes meet
                // so the player slides along inside corners instead of getting stuck.
                if (i > 0 && firstNormal != Vector3.zero)
                {
                    Vector3 crease = Vector3.Cross(firstNormal, hit.normal);
                    if (crease.sqrMagnitude > 1e-6f)
                    {
                        crease.Normalize();
                        delta = crease * Vector3.Dot(remainder, crease);
                    }
                    else delta = Vector3.zero; // two opposing walls: stop
                }
                else
                {
                    delta = Vector3.ProjectOnPlane(remainder, hit.normal);
                    firstNormal = hit.normal;
                }
                blockedNormal = hit.normal;
            }
            // Iterative depenetration: multiple passes to handle overlapping with several colliders at once.
            for (int p = 0; p < MaxDepenetrationPasses; p++)
            {
                if (!world.Depenetrate(head, head + drop, radius, out Vector3 push)) break;
                push = Vector3.ClampMagnitude(push, MaxDepenetrationPush);
                head += push;
                if (push.sqrMagnitude < 1e-8f) break;
            }
            return head;
        }

        bool ProbeGround()
        {
            Vector3 drop = Vector3.down * settings.bodyDrop;
            // Slightly inset radius so edges don't falsely detect ground on walls.
            // Probe distance covers skin + small steps so grounded state is stable.
            if (world.Cast(Head, Head + drop, settings.bodyRadius * 0.9f, Vector3.down, 0.08f, out CastHit hit)
                && IsWalkable(hit.normal))
            {
                groundSurface = hit.surface;
                groundNormal = hit.normal;
                return true;
            }
            groundSurface = SurfaceInfo.Default;
            groundNormal = Vector3.up;
            return false;
        }
    }
}
