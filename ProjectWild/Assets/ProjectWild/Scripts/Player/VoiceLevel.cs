using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>
    /// Reads the headset microphone and reports how loud the player is, 0 to 1, through a VoiceMeter.
    /// Safe when there is no microphone or the permission is denied: it simply reports silence and keeps
    /// trying, so it never throws and never stalls the game.
    /// </summary>
    public class VoiceLevel : MonoBehaviour
    {
        public float gain = 7f;

        public float Loudness => meter.Loudness;
        public VoiceTier Tier => meter.Tier;

        readonly VoiceMeter meter = new VoiceMeter();
        readonly float[] buffer = new float[256];
        AudioClip clip;
        string device;

        void Start()
        {
#if UNITY_ANDROID && !UNITY_EDITOR
            if (!UnityEngine.Android.Permission.HasUserAuthorizedPermission(UnityEngine.Android.Permission.Microphone))
                UnityEngine.Android.Permission.RequestUserPermission(UnityEngine.Android.Permission.Microphone);
#endif
            Begin();
        }

        void Begin()
        {
            if (Microphone.devices.Length == 0) return;
            device = Microphone.devices[0];
            clip = Microphone.Start(device, true, 1, 16000);
        }

        void Update()
        {
            float dt = Time.deltaTime;
            if (clip == null)
            {
                if (Microphone.devices.Length > 0) Begin();  // a headset mic may arrive a frame or two late
                meter.Push(0f, dt);
                return;
            }

            int pos = Microphone.GetPosition(device);
            if (pos < buffer.Length) { meter.Push(0f, dt); return; }

            clip.GetData(buffer, pos - buffer.Length);
            float sum = 0f;
            for (int i = 0; i < buffer.Length; i++) sum += buffer[i] * buffer[i];
            meter.Push(Mathf.Sqrt(sum / buffer.Length) * gain, dt);
        }

        void OnDisable()
        {
            if (clip == null) return;
            Microphone.End(device);
            clip = null;
        }
    }
}
