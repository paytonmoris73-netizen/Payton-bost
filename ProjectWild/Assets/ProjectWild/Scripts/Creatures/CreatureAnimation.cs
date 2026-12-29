using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>
    /// Procedural animation: breathing, blinking, crest sway and the voice-driven face.
    /// Drivers (idle display, remote player, the local voice mirror) set Speed, Loudness and the hands;
    /// this turns that into a pose every frame. Loudness is smoothed here as well as in the voice meter,
    /// so the expression eases between shapes and never snaps.
    /// </summary>
    public class CreatureAnimation : MonoBehaviour
    {
        public Expression expression = Expression.Neutral;
        public float Speed { get; set; }

        /// <summary>How loud the player is, 0 to 1. Drives how goofy the face gets.</summary>
        public float Loudness { get; set; }

        CreatureAppearance look;
        Vector3 headRest;
        Quaternion[] crestRest;
        float phase, nextBlink, blink, shownLoud;

        public void Bind(CreatureAppearance appearance)
        {
            look = appearance;
            if (look == null || look.Head == null) { enabled = false; return; }
            headRest = look.Head.localPosition;
            crestRest = new Quaternion[look.Crest.Length];
            for (int i = 0; i < crestRest.Length; i++) crestRest[i] = look.Crest[i].localRotation;
            phase = Random.value * 10f;
            enabled = true;
        }

        // After other scripts have placed the hands.
        void LateUpdate()
        {
            if (look != null) look.StretchArms();
        }

        void Update()
        {
            if (look == null || look.Head == null) return;
            float t = Time.time + phase;

            // Breathing: the head rides up and down a few millimetres. Position only, so it never fights
            // the face pose, which owns the head's rotation.
            look.Head.localPosition = headRest + Vector3.up * (Mathf.Sin(t * (2f + Speed)) * 0.008f);

            float sway = Mathf.Sin(t * (3f + Speed * 2f)) * (3f + Speed * 4f);
            for (int i = 0; i < crestRest.Length; i++)
                look.Crest[i].localRotation = crestRest[i] * Quaternion.Euler(sway * (i % 2 == 0 ? 1f : -1f), 0f, 0f);

            if (Time.time > nextBlink) { blink = 0.12f; nextBlink = Time.time + Random.Range(2f, 5f); }
            blink -= Time.deltaTime;

            // A preset expression sets a floor under the voice, so an idle display still smiles or gasps.
            float floor = expression == Expression.Happy ? 0.3f : expression == Expression.Surprised ? 0.72f : 0f;
            float target = Mathf.Max(Mathf.Clamp01(Loudness), floor);
            shownLoud = Mathf.MoveTowards(shownLoud, target, Time.deltaTime * 8f);

            look.FacePose(shownLoud, blink > 0f ? 1f : 0f);
        }
    }
}
