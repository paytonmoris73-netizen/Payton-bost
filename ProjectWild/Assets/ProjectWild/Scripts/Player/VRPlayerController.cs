using System;
using System.Collections.Generic;
using ProjectWild.Core;
using ProjectWild.World;
using UnityEngine;
using UnityEngine.XR;

namespace ProjectWild.Player
{
    /// <summary>
    /// The local first person player. Reads tracking, runs the movement engine and places the rig.
    /// The transform of this object is the tracking origin; the camera and hands are its children.
    /// </summary>
    [RequireComponent(typeof(PlayerLocomotion), typeof(PlayerClimbing), typeof(PlayerJumping))]
    [DefaultExecutionOrder(-50)]
    public class VRPlayerController : MonoBehaviour
    {
        public Transform head;                 // the camera
        public VRHandController leftHand;
        public VRHandController rightHand;
        public ComfortOverlay overlay;
        public SpawnManager spawns;
        public float killHeight = -15f;

        public ComfortSettings Comfort { get; private set; }
        public LocomotionSimulator Simulator { get; private set; }
        public bool InputSuspended { get; set; }
        public event Action MenuToggled;

        // --- What multiplayer reads off the local player each frame ---
        /// <summary>Which WILD this player wears (0..3), for remote avatars to match.</summary>
        public byte CreatureId { get; set; }
        public Vector3 HeadWorld => head != null ? head.position : transform.position;
        public Quaternion HeadRotationWorld => head != null ? head.rotation : transform.rotation;
        public Vector3 LeftHandWorld => leftHand != null ? transform.TransformPoint(leftHand.LocalPosition) : transform.position;
        public Vector3 RightHandWorld => rightHand != null ? transform.TransformPoint(rightHand.LocalPosition) : transform.position;
        public Quaternion LeftHandRotationWorld => leftHand != null ? transform.rotation * leftHand.LocalRotation : transform.rotation;
        public Quaternion RightHandRotationWorld => rightHand != null ? transform.rotation * rightHand.LocalRotation : transform.rotation;

        PlayerLocomotion locomotion;
        PlayerClimbing climbing;
        PlayerJumping jumping;
        InputDevice headDevice;
        Vector3 headLocal, lastHeadLocal;
        Quaternion headRotation = Quaternion.identity;
        bool hasHeadPose, snapReady = true;
        float warmUp = 0.5f;
        readonly List<XRInputSubsystem> inputSubsystems = new List<XRInputSubsystem>();

        void Awake()
        {
            locomotion = GetComponent<PlayerLocomotion>();
            climbing = GetComponent<PlayerClimbing>();
            jumping = GetComponent<PlayerJumping>();
            if (head == null || leftHand == null || rightHand == null)
            {
                Debug.LogError("VRPlayerController: head and both hands must be assigned.", this);
                enabled = false;
                return;
            }
            Comfort = ComfortSettings.Load();
        }

        void Start()
        {
            SubsystemManager.GetSubsystems(inputSubsystems);
            foreach (var s in inputSubsystems) s.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor);
            Simulator = locomotion.Initialise(transform.position + Vector3.up, Comfort);
            Comfort.Changed += OnComfortChanged;
            Respawn();
        }

        void OnEnable() => Application.onBeforeRender += ApplyHeadRotation;
        void OnDisable() => Application.onBeforeRender -= ApplyHeadRotation;
        void OnDestroy() { if (Comfort != null) Comfort.Changed -= OnComfortChanged; }
        void OnComfortChanged() => locomotion.Apply(Comfort);

        void Update()
        {
            float dt = Time.deltaTime;
            bool hadPose = hasHeadPose;
            PollHead();
            leftHand.Poll();
            rightHand.Poll();
            if (leftHand.MenuPressed) MenuToggled?.Invoke();

            // Wait for tracking to settle so the first poses do not fling the player.
            if (!hadPose || warmUp > 0f)
            {
                lastHeadLocal = headLocal;
                if (hasHeadPose) warmUp -= dt;
                Place();
                return;
            }

            Turn(dt);
            if (!InputSuspended) jumping.Handle(Simulator, rightHand);

            Vector3 headMove = transform.rotation * (headLocal - lastHeadLocal);
            lastHeadLocal = headLocal;
            // A tracking jump (headset removed, recentre) must not move the body.
            // Threshold scales with dt so a fast but legitimate head turn at low FPS isn't rejected.
            float maxHeadMove = Mathf.Max(0.5f, dt * 8f);
            if (headMove.sqrMagnitude > maxHeadMove * maxHeadMove) { headMove = Vector3.zero; Simulator.ReleaseContacts(); }

            Simulator.Step(dt, headMove, Input(leftHand), Input(rightHand));
            climbing.Observe(Simulator, leftHand, rightHand);
            Place();

            if (overlay != null)
                overlay.Tick(climbing.Holding ? 0f : Simulator.Velocity.magnitude, Comfort.vignette);
            if (Simulator.Head.y < killHeight) Respawn();
        }

        HandInput Input(VRHandController hand) => new HandInput
        {
            tracked = hand.Tracked,
            offset = transform.rotation * (hand.LocalPosition - headLocal),
            grip = hand.Grip
        };

        void PollHead()
        {
            if (!headDevice.isValid) headDevice = InputDevices.GetDeviceAtXRNode(XRNode.CenterEye);
            if (headDevice.isValid
                && headDevice.TryGetFeatureValue(CommonUsages.centerEyePosition, out Vector3 p)
                && headDevice.TryGetFeatureValue(CommonUsages.centerEyeRotation, out Quaternion r))
            {
                headLocal = p;
                headRotation = r;
                hasHeadPose = true;
            }
        }

        // Latest head pose just before rendering keeps head tracking latency low.
        void ApplyHeadRotation()
        {
            if (!headDevice.isValid || !headDevice.TryGetFeatureValue(CommonUsages.centerEyeRotation, out Quaternion r))
                return;
            head.localRotation = r;
        }

        void Place()
        {
            if (Simulator == null) return;
            // Keep the camera exactly on the simulated head.
            transform.position = Simulator.Head - transform.rotation * headLocal;
            head.localPosition = headLocal;
            head.localRotation = headRotation;
            Show(leftHand, Simulator.Left);
            Show(rightHand, Simulator.Right);
        }

        void Show(VRHandController hand, HandState state)
        {
            Vector3 position = state.initialised ? state.position : transform.TransformPoint(hand.LocalPosition);
            hand.Show(position, transform.rotation * hand.LocalRotation);
        }

        void Turn(float dt)
        {
            if (InputSuspended || Comfort.turnMode == TurnMode.Off || climbing.Holding) return;
            float x = rightHand.Stick.x;
            if (Comfort.turnMode == TurnMode.Snap)
            {
                if (Mathf.Abs(x) < 0.3f) snapReady = true;
                else if (snapReady && Mathf.Abs(x) > 0.7f)
                {
                    snapReady = false;
                    Rotate(Mathf.Sign(x) * Comfort.snapDegrees);
                }
            }
            else if (Mathf.Abs(x) > 0.2f) Rotate(x * Comfort.smoothDegreesPerSecond * dt);
        }

        /// <summary>Turns the rig around the head so the view does not translate.</summary>
        void Rotate(float degrees)
        {
            var turn = Quaternion.Euler(0f, degrees, 0f);
            transform.rotation = turn * transform.rotation;
            Simulator.RotateVelocity(turn);
            Simulator.ReleaseContacts();
        }

        public void Recenter()
        {
            foreach (var s in inputSubsystems) s.TryRecenter(); // some runtimes refuse in floor mode
            float yaw = (transform.rotation * headRotation).eulerAngles.y;
            float wanted = spawns != null ? spawns.LastFacing : 0f;
            Rotate(Mathf.DeltaAngle(yaw, wanted));
            lastHeadLocal = headLocal;
        }

        public void Respawn()
        {
            Vector3 position = new Vector3(0f, 1f, 0f);
            float facing = 0f;
            if (spawns != null) spawns.Next(out position, out facing);
            float yaw = (transform.rotation * headRotation).eulerAngles.y;
            transform.rotation = Quaternion.Euler(0f, Mathf.DeltaAngle(yaw, facing), 0f) * transform.rotation;
            var s = Simulator.settings;
            Simulator.Teleport(position + Vector3.up * (s.bodyDrop + s.bodyRadius + 0.05f));
            lastHeadLocal = headLocal;
            if (overlay != null) overlay.FadeFromBlack();
            Place();
        }
    }
}
