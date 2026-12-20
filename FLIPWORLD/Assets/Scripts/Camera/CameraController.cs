using UnityEngine;
using FlipWorld.Core;

namespace FlipWorld.Camera
{
    public class CameraController : MonoBehaviour
    {
        [Header("Target")]
        [SerializeField] private Transform target;
        [SerializeField] private Vector3 offset = new Vector3(0, 3f, -8f);

        [Header("Following")]
        [SerializeField] private float followSpeed = 8f;
        [SerializeField] private float lookAheadDistance = 2f;
        [SerializeField] private float lookAheadSpeed = 3f;

        [Header("Rotation")]
        [SerializeField] private float orbitSensitivity = 3f;
        [SerializeField] private float pitchMin = -20f;
        [SerializeField] private float pitchMax = 60f;
        [SerializeField] private float autoAlignSpeed = 2f;

        [Header("Gravity Alignment")]
        [SerializeField] private float gravityAlignSpeed = 5f;

        [Header("Collision")]
        [SerializeField] private float collisionRadius = 0.3f;
        [SerializeField] private LayerMask collisionMask = ~0;

        private float _yaw;
        private float _pitch = 15f;
        private Quaternion _gravityRotation = Quaternion.identity;
        private Vector3 _currentLookAhead;
        private GravityController _targetGravity;

        private Vector2 _lookInput;

        private void Start()
        {
            if (target != null)
            {
                _targetGravity = target.GetComponent<GravityController>();
                _yaw = target.eulerAngles.y;
            }
        }

        public void SetLookInput(Vector2 input) { _lookInput = input; }

        public void SetTarget(Transform t)
        {
            target = t;
            if (t != null) _targetGravity = t.GetComponent<GravityController>();
        }

        private void LateUpdate()
        {
            if (target == null) return;

            UpdateGravityAlignment();
            UpdateOrbit();
            UpdatePosition();
        }

        private void UpdateGravityAlignment()
        {
            if (_targetGravity == null) return;

            Quaternion targetGravRot = Quaternion.FromToRotation(Vector3.up, _targetGravity.UpDirection);
            _gravityRotation = Quaternion.Slerp(_gravityRotation, targetGravRot, gravityAlignSpeed * Time.deltaTime);
        }

        private void UpdateOrbit()
        {
            _yaw += _lookInput.x * orbitSensitivity;
            _pitch -= _lookInput.y * orbitSensitivity;
            _pitch = Mathf.Clamp(_pitch, pitchMin, pitchMax);
        }

        private void UpdatePosition()
        {
            Quaternion orbitRotation = _gravityRotation * Quaternion.Euler(_pitch, _yaw, 0);

            Vector3 up = _targetGravity != null ? _targetGravity.UpDirection : Vector3.up;
            Rigidbody targetRb = target.GetComponent<Rigidbody>();
            Vector3 velocity = targetRb != null ? targetRb.linearVelocity : Vector3.zero;
            Vector3 horizontalVel = velocity - Vector3.Dot(velocity, up) * up;

            _currentLookAhead = Vector3.Lerp(
                _currentLookAhead,
                horizontalVel.normalized * lookAheadDistance,
                lookAheadSpeed * Time.deltaTime
            );

            Vector3 focusPoint = target.position + _currentLookAhead;
            Vector3 desiredPosition = focusPoint + orbitRotation * offset;

            Vector3 direction = desiredPosition - focusPoint;
            float distance = direction.magnitude;

            if (Physics.SphereCast(focusPoint, collisionRadius, direction.normalized,
                out RaycastHit hit, distance, collisionMask, QueryTriggerInteraction.Ignore))
            {
                desiredPosition = focusPoint + direction.normalized * (hit.distance - collisionRadius * 0.5f);
            }

            transform.position = Vector3.Lerp(transform.position, desiredPosition, followSpeed * Time.deltaTime);
            transform.rotation = Quaternion.LookRotation(focusPoint - transform.position, _gravityRotation * Vector3.up);
        }
    }
}
