using UnityEngine;

namespace ProjectWild.Core
{
    /// <summary>How loud the player is, in four readable steps.</summary>
    public enum VoiceTier { Quiet, Normal, Loud, ExtraLoud }

    /// <summary>
    /// Turns a stream of microphone amplitudes into one smoothed loudness, 0 to 1, and a tier.
    /// Pure logic with no microphone of its own: feed it amplitudes, read <see cref="Loudness"/>.
    /// Loudness rises fast so a shout shows at once and falls slowly so the face never flickers,
    /// which is what keeps the expression from fading in and out.
    /// </summary>
    public class VoiceMeter
    {
        // Amplitudes (0..1 RMS) at or below floor read as silence; at or above ceil read as a full shout.
        public float floor = 0.012f;
        public float ceil = 0.3f;
        public float attack = 22f;   // how fast loudness climbs, per second
        public float release = 7f;   // how slowly it falls

        /// <summary>Smoothed loudness, always between 0 and 1.</summary>
        public float Loudness { get; private set; }

        /// <summary>Feed one amplitude reading (0..1) and the time since the last one.</summary>
        public void Push(float amplitude, float dt)
        {
            if (dt <= 0f) return;
            float target = Mathf.Clamp01(Mathf.InverseLerp(floor, ceil, amplitude));
            float rate = target > Loudness ? attack : release;
            float k = 1f - Mathf.Exp(-rate * dt);     // frame-rate independent smoothing
            Loudness = Mathf.Clamp01(Loudness + (target - Loudness) * k);
        }

        public void Reset() => Loudness = 0f;

        /// <summary>The step the current loudness falls into. Thresholds overlap the face blend, so this is for labels, not for driving the face.</summary>
        public VoiceTier Tier =>
            Loudness < 0.12f ? VoiceTier.Quiet :
            Loudness < 0.45f ? VoiceTier.Normal :
            Loudness < 0.8f ? VoiceTier.Loud : VoiceTier.ExtraLoud;
    }
}
