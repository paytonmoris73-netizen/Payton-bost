using UnityEngine;
using System.Collections;

namespace FlipWorld.Core
{
    public class GravityTransitionSystem : MonoBehaviour
    {
        [Header("Transition Settings")]
        [SerializeField] private float transitionDuration = 0.3f;
        [SerializeField] private AnimationCurve transitionCurve = AnimationCurve.EaseInOut(0, 0, 1, 1);
        [SerializeField] private float cooldownTime = 0.15f;

        [Header("Effects")]
        [SerializeField] private bool slowTimeOnFlip = true;
        [SerializeField] private float timeSlowFactor = 0.6f;
        [SerializeField] private float timeSlowDuration = 0.15f;

        private GravityController _gravity;
        private Rigidbody _rb;
        private bool _isTransitioning;
        private float _lastFlipTime;

        private Quaternion _orientationFrom;
        private Quaternion _orientationTo;
        private float _transitionProgress;

        public bool IsTransitioning => _isTransitioning;
        public Quaternion CurrentOrientation { get; private set; }

        private void Awake()
        {
            _gravity = GetComponent<GravityController>();
            _rb = GetComponent<Rigidbody>();
            CurrentOrientation = transform.rotation;
        }

        public bool TryFlipGravity(GravityAxis targetAxis)
        {
            if (_isTransitioning) return false;
            if (Time.time - _lastFlipTime < cooldownTime) return false;
            if (targetAxis == _gravity.CurrentAxis) return false;

            _lastFlipTime = Time.time;

            RedirectVelocity(targetAxis);

            _gravity.SetGravityAxis(targetAxis);

            StartCoroutine(TransitionCoroutine(targetAxis));

            return true;
        }

        public bool TryFlipToSurface(Vector3 surfaceNormal)
        {
            GravityAxis target = GravityDirectionHelper.FromSurfaceNormal(surfaceNormal);
            return TryFlipGravity(target);
        }

        private void RedirectVelocity(GravityAxis targetAxis)
        {
            Vector3 currentUp = _gravity.UpDirection;
            Vector3 newUp = -GravityDirectionHelper.ToVector(targetAxis);
            Vector3 velocity = _rb.linearVelocity;

            float verticalSpeed = Vector3.Dot(velocity, currentUp);
            Vector3 horizontalVelocity = velocity - currentUp * verticalSpeed;

            _rb.linearVelocity = horizontalVelocity + newUp * Mathf.Max(verticalSpeed * 0.3f, 0f);
        }

        private IEnumerator TransitionCoroutine(GravityAxis targetAxis)
        {
            _isTransitioning = true;
            _orientationFrom = transform.rotation;
            _orientationTo = GravityDirectionHelper.ToOrientation(targetAxis);

            if (slowTimeOnFlip)
                StartCoroutine(TimeSlow());

            _transitionProgress = 0f;

            while (_transitionProgress < 1f)
            {
                _transitionProgress += Time.unscaledDeltaTime / transitionDuration;
                float t = transitionCurve.Evaluate(Mathf.Clamp01(_transitionProgress));

                CurrentOrientation = Quaternion.Slerp(_orientationFrom, _orientationTo, t);

                yield return null;
            }

            CurrentOrientation = _orientationTo;
            _isTransitioning = false;
        }

        private IEnumerator TimeSlow()
        {
            Time.timeScale = timeSlowFactor;
            yield return new WaitForSecondsRealtime(timeSlowDuration);
            Time.timeScale = 1f;
        }

        private void LateUpdate()
        {
            if (_isTransitioning)
            {
                transform.rotation = CurrentOrientation;
            }
        }
    }
}
