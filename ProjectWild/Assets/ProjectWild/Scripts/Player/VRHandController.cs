using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR;
#if WILD_XR_HANDS
using UnityEngine.XR.Hands;
#endif

namespace ProjectWild.Player
{
    /// <summary>
    /// One tracked hand, from a controller or from optical hand tracking.
    /// Poses are in tracking space (relative to the rig origin).
    /// </summary>
    public class VRHandController : MonoBehaviour
    {
        public bool isLeft;
        [Tooltip("Visual hand. Placed at the collision constrained position, not the raw pose.")]
        public Transform visual;

        public bool Tracked { get; private set; }
        public bool UsingHandTracking { get; private set; }
        public Vector3 LocalPosition { get; private set; }
        public Quaternion LocalRotation { get; private set; } = Quaternion.identity;
        public bool Grip { get; private set; }
        public Vector2 Stick { get; private set; }
        public bool PrimaryPressed { get; private set; }  // true for one frame
        public bool MenuPressed { get; private set; }     // true for one frame

        bool primaryHeld, menuHeld;
        InputDevice device;
#if WILD_XR_HANDS
        XRHandSubsystem handSubsystem;
        readonly List<XRHandSubsystem> subsystems = new List<XRHandSubsystem>();
        static readonly XRHandJointID[] Fingertips =
            { XRHandJointID.IndexTip, XRHandJointID.MiddleTip, XRHandJointID.RingTip, XRHandJointID.LittleTip };
#endif

        public void Poll()
        {
            PrimaryPressed = MenuPressed = false;
            UsingHandTracking = false;
            if (!device.isValid)
                device = InputDevices.GetDeviceAtXRNode(isLeft ? XRNode.LeftHand : XRNode.RightHand);

            bool controller = device.isValid
                && device.TryGetFeatureValue(CommonUsages.devicePosition, out Vector3 position)
                && device.TryGetFeatureValue(CommonUsages.deviceRotation, out Quaternion rotation)
                && (!device.TryGetFeatureValue(CommonUsages.isTracked, out bool tracked) || tracked);

            if (controller)
            {
                device.TryGetFeatureValue(CommonUsages.devicePosition, out position);
                device.TryGetFeatureValue(CommonUsages.deviceRotation, out rotation);
                LocalPosition = position;
                LocalRotation = rotation;
                Tracked = true;
                device.TryGetFeatureValue(CommonUsages.grip, out float grip);
                // Hysteresis so a half squeezed grip does not flicker.
                Grip = grip > (Grip ? 0.35f : 0.6f);
                device.TryGetFeatureValue(CommonUsages.primary2DAxis, out Vector2 stick);
                Stick = stick;
                device.TryGetFeatureValue(CommonUsages.primaryButton, out bool primary);
                device.TryGetFeatureValue(CommonUsages.menuButton, out bool menu);
                PrimaryPressed = primary && !primaryHeld;
                MenuPressed = menu && !menuHeld;
                primaryHeld = primary;
                menuHeld = menu;
                return;
            }

            Stick = Vector2.zero;
            primaryHeld = menuHeld = false;
            Tracked = PollHandTracking();
            if (!Tracked) Grip = false;
        }

        bool PollHandTracking()
        {
#if WILD_XR_HANDS
            if (handSubsystem == null || !handSubsystem.running)
            {
                SubsystemManager.GetSubsystems(subsystems);
                handSubsystem = subsystems.Count > 0 ? subsystems[0] : null;
                if (handSubsystem == null) return false;
            }
            XRHand hand = isLeft ? handSubsystem.leftHand : handSubsystem.rightHand;
            if (!hand.isTracked || !hand.GetJoint(XRHandJointID.Palm).TryGetPose(out Pose palm)) return false;

            LocalPosition = palm.position;
            LocalRotation = palm.rotation;
            UsingHandTracking = true;

            // A closed fist is a grip.
            float total = 0f;
            int count = 0;
            for (int i = 0; i < Fingertips.Length; i++)
                if (hand.GetJoint(Fingertips[i]).TryGetPose(out Pose tip))
                {
                    total += Vector3.Distance(tip.position, palm.position);
                    count++;
                }
            if (count > 0) Grip = total / count < (Grip ? 0.085f : 0.065f);
            return true;
#else
            return false;
#endif
        }

        public void Vibrate(float amplitude, float seconds)
        {
            if (device.isValid) device.SendHapticImpulse(0, amplitude, seconds);
        }

        public void Show(Vector3 worldPosition, Quaternion worldRotation)
        {
            if (visual == null) return;
            if (visual.gameObject.activeSelf != Tracked) visual.gameObject.SetActive(Tracked);
            if (Tracked) visual.SetPositionAndRotation(worldPosition, worldRotation);
        }
    }
}
